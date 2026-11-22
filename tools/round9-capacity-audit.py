#!/usr/bin/env python3
"""Read-only R8 replay plus causal capacity accounting; original diagnostics stay intact.

Copies the SHA-pinned R8 runner bytes into a new R9 output root, never edits R8.
The independent demand calculator reads BEFORE claims/quantities and source capacities.
Reason aliases are an audit category only, not a rewrite of saved direction diagnostics.
"""
from pathlib import Path
import argparse, collections, csv, gzip, hashlib, json, shutil, subprocess, time

PRIVATE = Path('/Users/jeonggyuju/KeepBoard-private')
OLD = PRIVATE / 'goal-eighth/replay'
OWN = PRIVATE / 'goal-ninth/p0'
CAPACITY_REASONS = frozenset(('capacity-exceeded', 'slot-capacity-exceeded'))


def sha(data):
    return hashlib.sha256(data).hexdigest()


def canonical(value):
    return json.dumps(value, ensure_ascii=False, sort_keys=True, separators=(',', ':'))


def disk(stage):
    free = shutil.disk_usage(PRIVATE).free
    return dict(stage=stage, at=time.time(), availableBytes=free, availableGiB=free / 2**30)


def capacity_reason(reason):
    return reason in CAPACITY_REASONS


def main():
    script_path = Path(__file__).resolve()
    script_sha = sha(script_path.read_bytes())
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--reference-run', type=Path, default=OLD / 'supervisor-current-01')
    ap.add_argument('--reference-demand', type=Path, default=OLD / 'original-demand-supervisor-01')
    ap.add_argument('--out', type=Path, required=True, help='New leaf below private goal-ninth/p0')
    ap.add_argument('--replay', action='store_true', help='Run the identical R8 runner in R9-local storage first')
    ap.add_argument('--after-config', type=Path, help='Optional pinned candidate config; defaults to the reference config value')
    ap.add_argument('--tsx', default='/Users/jeonggyuju/Project_folder/KeepBoard/node_modules/.bin/tsx')
    args = ap.parse_args()
    out, reference, old_demand = args.out.resolve(), args.reference_run.resolve(), args.reference_demand.resolve()
    assert out.is_relative_to(OWN) and out != OWN and not out.exists(), 'Output must be a new R9 private leaf'
    before_space = disk('before'); assert before_space['availableGiB'] >= 10, 'Disk stop below10GiB'
    out.mkdir(parents=True); work = out / 'work'; work.mkdir()
    pins = {}

    def read(path):
        path = Path(path).resolve(); assert '.keepboard' not in path.parts
        data = path.read_bytes(); pins[str(path)] = dict(path=str(path), sha256=sha(data), bytes=len(data))
        return data

    def load(path):
        return json.loads(read(path))

    def write(name, value):
        (out / name).write_text(json.dumps(value, ensure_ascii=False, indent=2) + '\n')

    def manifest_check(root):
        manifest = load(root / 'manifest.json')
        for entry in manifest['files']:
            file = (root / entry['path']).resolve()
            assert file.is_relative_to(root), 'Manifest escapes its original evidence directory'
            assert sha(read(file)) == entry['sha256'], 'Original evidence SHA mismatch: ' + str(file)
        return manifest

    write('space-before.json', before_space)
    outcome = 'failed'
    try:
        ref_manifest = manifest_check(reference)
        demand_manifest = manifest_check(old_demand)
        ref_pins = load(reference / 'pins.json')
        original_files = {
            'run.py': ref_manifest['runnerPySHA256'],
            'run.mts': ref_pins['runnerSHA256'],
            'product-adapter.mts': ref_pins['adapterSHA256'],
            'original-demand.py': demand_manifest['scriptSHA256'],
        }
        for name, expected in original_files.items():
            data = read(OLD / name); assert sha(data) == expected, 'Original runner changed: ' + name
            (work / name).write_bytes(data)
        input_path = Path(ref_pins['inputsPath']); packed = read(input_path)
        assert sha(packed) == ref_pins['compressedSHA256']
        assert sha(gzip.decompress(packed)) == ref_pins['expandedSHA256']
        run = reference
        commands = []

        def execute(cmd, log):
            commands.append(cmd)
            with (out / log).open('x') as stream:
                result = subprocess.run(cmd, stdout=stream, stderr=subprocess.STDOUT, cwd=work)
            assert result.returncode == 0, 'Command failed; see ' + str(out / log)

        if args.replay:
            (work / 'before-config.json').write_text(json.dumps(ref_pins['beforeConfig']['value']) + '\n')
            after = load(args.after_config) if args.after_config else ref_pins['afterConfig']['value']
            (work / 'after-config.json').write_text(json.dumps(after) + '\n')
            run = work / 'replay'
            execute(['python3', str(work / 'run.py'), '--inputs', str(input_path),
                     '--before-config', str(work / 'before-config.json'),
                     '--after-config', str(work / 'after-config.json'), '--tsx', args.tsx,
                     '--out', str(run)], 'replay-command.log')
        demand = work / 'original-demand'
        execute(['python3', str(work / 'original-demand.py'), '--run', str(run), '--out', str(demand)], 'demand-command.log')
        demand_rows = load(demand / 'changed-acceptances.json')
        demand_summary = load(demand / 'summary.json')
        raw_losses = load(run / 'accepted-losses.json')
        raw_summary = load(run / 'summary.json')
        ref_losses = load(reference / 'accepted-losses.json')
        full = {r['key']: r for r in map(json.loads, gzip.decompress(read(run / 'full-projections.jsonl.gz')).splitlines())}
        old_full = {r['key']: r for r in map(json.loads, gzip.decompress(read(reference / 'full-projections.jsonl.gz')).splitlines())}
        assert set(full) == set(old_full)
        invariants = []
        for key, entry in full.items():
            old = old_full[key]
            checks = {side + '.' + field: entry[side][field] == old[side][field]
                      for side in ('before', 'after')
                      for field in ('request', 'declarations', 'projection', 'accepted', 'diagnostics')}
            invariants.append(dict(key=key, identical=all(checks.values()), checks=checks))
        assert all(v['identical'] for v in invariants), 'STOP: original accepted output or specific diagnostic changed'
        assert raw_losses == ref_losses, 'Original R8 loss/reason attribution changed'
        assert load(demand / 'original-groups.json') == load(old_demand / 'original-groups.json'), 'Independent original demand differs from R8'
        assert len(raw_losses) == len(demand_rows)
        assert demand_summary['unresolvedChangedAcceptances'] == demand_summary['declarationAmbiguities'] == 0
        assert demand_summary['changesWithoutProvenOriginalExcess'] == 0

        # Both equivalent capacity names pass; specific noncapacity names never become aliases.
        alias_checks = {name: capacity_reason(name) for name in
                        ('capacity-exceeded', 'slot-capacity-exceeded', 'slot-direction-incompatible', 'slot-component-incompatible')}
        assert alias_checks == {'capacity-exceeded': True, 'slot-capacity-exceeded': True,
                                'slot-direction-incompatible': False, 'slot-component-incompatible': False}
        rows = []; reason_counts = collections.Counter()
        for index, (raw, proof) in enumerate(zip(raw_losses, demand_rows)):
            assert index == proof['changedAcceptanceIndex']
            assert (raw['key'], raw['kind'], raw['acceptanceKey'], raw['before'], raw['after']) == (
                proof['key'], proof['kind'], proof['acceptanceKey'], proof['before'], proof['after'])
            refs = set(raw['before']['observationRefs'])
            spatial = full[raw['key']]['after']['projection']['result'].get('spatial') or {}
            diagnostics = [v for v in spatial.get('slotValidation', []) if v['observationRef'] in refs]
            reasons = [issue['reason'] for v in diagnostics for issue in v['issues']]
            reason_counts.update(reasons)
            direct = any(capacity_reason(reason) for reason in reasons)
            proven = proof['independentlyProvenOriginalExcess']
            included = direct or proven
            rows.append(dict(changedAcceptanceIndex=index, key=raw['key'], gameId=raw['gameId'],
                             kind=raw['kind'], acceptanceKey=raw['acceptanceKey'], observationRefs=sorted(refs),
                             originalLoss=raw, originalLossSHA256=sha(canonical(raw).encode()),
                             specificDiagnosticReasons=reasons, specificDiagnostic=diagnostics,
                             specificDiagnosticSHA256=sha(canonical(diagnostics).encode()),
                             auditCategory='original-capacity-consequence' if included else 'outside-proven-original-capacity',
                             attributionBasis='capacity-reason-and-original-demand' if direct and proven else
                                 'capacity-reason' if direct else 'independent-original-demand' if proven else 'unresolved',
                             originalDemandProof=proof, originalSpecificDiagnosticRewritten=False))
        summary = dict(calls=raw_summary['calls'], photos=raw_summary['photos'],
                       originalAcceptedChanges=len(rows), includedByOriginalDemand=sum(r['originalDemandProof']['independentlyProvenOriginalExcess'] for r in rows),
                       includedByEquivalentCapacityReason=sum(any(capacity_reason(x) for x in r['specificDiagnosticReasons']) for r in rows),
                       causalCapacityConsequences=sum(r['auditCategory'] == 'original-capacity-consequence' for r in rows),
                       outsideProvenOriginalCapacity=sum(r['auditCategory'] != 'original-capacity-consequence' for r in rows),
                       specificDiagnosticReasonCounts=dict(reason_counts),
                       rawR8NonExcessAcceptedChangesUnmodified=raw_summary['nonExcessAcceptedChanges'],
                       allOriginalLossRowsIdentical=raw_losses == ref_losses,
                       allOriginalAcceptedOutputsAndSpecificDiagnosticsIdentical=all(v['identical'] for v in invariants),
                       originalDemandCellsIdentical=True, equivalentCapacityReasonNames=sorted(CAPACITY_REASONS),
                       savedDiagnosticsRewritten=0, providerCalls=0,
                       limit='Original demand is a causal policy-boundary proof, not a claim that every original photographic placement was correct.')
        assert summary['includedByOriginalDemand'] == summary['originalAcceptedChanges'] == 54
        assert summary['outsideProvenOriginalCapacity'] == 0
        write('causal-losses.json', rows); write('invariants.json', invariants); write('alias-checks.json', alias_checks)
        write('summary.json', summary)
        with (out / 'causal-losses.csv').open('x', newline='') as stream:
            writer = csv.writer(stream); writer.writerow(['key', 'kind', 'acceptanceKey', 'observationRefs', 'specificDiagnosticReasons', 'auditCategory', 'attributionBasis', 'originalLossSHA256'])
            for r in rows:
                writer.writerow([r['key'], r['kind'], r['acceptanceKey'], json.dumps(r['observationRefs']), json.dumps(r['specificDiagnosticReasons']), r['auditCategory'], r['attributionBasis'], r['originalLossSHA256']])
        for pin in list(pins.values()):
            assert sha(Path(pin['path']).read_bytes()) == pin['sha256'], 'Read source changed during audit'
        write('input-pins.json', list(pins.values())); write('commands.json', commands)
        outcome = 'complete'; print(json.dumps(summary, ensure_ascii=False))
    finally:
        write('space-after.json', disk('after')); write('status.json', dict(outcome=outcome))
        assert sha(script_path.read_bytes()) == script_sha, 'Audit source changed during execution'
        files = [dict(path=str(p.relative_to(out)), sha256=sha(p.read_bytes()), bytes=p.stat().st_size)
                 for p in sorted(out.rglob('*')) if p.is_file() and p != out / 'manifest.json']
        write('manifest.json', dict(scriptPath=str(script_path), scriptSHA256=script_sha, files=files))


if __name__ == '__main__':
    main()
