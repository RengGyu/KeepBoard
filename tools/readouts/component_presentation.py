"""Display-only declarations derived from existing catalogs and authored field semantics.
Never writes a readout, pack, profile, photo definition or judgment contract.
"""
from pathlib import Path
import hashlib, json

LITERAL_TYPES={'text','enum','integer','boolean'}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pointer(s):return str(s).replace('~','~0').replace('/','~1')

def generate_presentation(root:Path,output:Path,report:Path):
    here=root/'tools/readouts';author_path=here/'component-presentation.source.json'
    author=json.loads(author_path.read_text());assert author['version']=='component-presentation-authoring-v1'
    profile_path=here/'profiles.tsv';target_path=here/'targets-117.source.json'
    targets=json.loads(target_path.read_text());target_map={g['gameId']:(i,g) for i,g in enumerate(targets)}
    profiles={}
    for number,line in enumerate(profile_path.read_text().splitlines(),1):
        if not line.strip() or line.startswith('#'):continue
        ident,body=line.split('|',1);fields=[]
        for value in body.split(';'):
            key,kind,label,*mode=value.strip().split(':')
            if not mode:fields.append(key)
        profiles[ident]=(number,fields)
    overrides={(c['gameId'],c['componentId']):(i,c) for i,c in enumerate(author['components'])}
    if len(overrides)!=len(author['components']):raise ValueError('Duplicate presentation authoring entry')
    inputs={};games=[];rows=[];seen=set()
    def source(path,p=None,line=None):
        relative=str(path.relative_to(root));sha=inputs.setdefault(relative,digest(path))
        return {'file':relative,'sha256':sha,**({'pointer':p} if p is not None else {}),**({'line':line} if line is not None else {})}
    def evidence(rule,ids,reason,path,p=None,line=None):return {'ruleId':rule,'propertyIds':ids,'reason':reason,'source':source(path,p,line)}
    for path in sorted((root/'shared/readouts/catalogs').glob('*.json')):
        for gid,d in sorted(json.loads(path.read_text()).items()):
            if gid in seen:raise ValueError('Duplicate catalog game')
            seen.add(gid);ti,target=target_map[gid]
            for key in ['gameId','runtimePackId','packVersion','editionId','sourceSHA']:
                if d[key]!=target[key]:raise ValueError('Presentation target pin mismatch: '+gid+'/'+key)
            components=[]
            for ci,c in enumerate(d['components']):
                ident=gid+'/'+c['id'];profile=profiles.get(ident);field_map={f['id']:f for f in c['fields']}
                visible={k:f for k,f in field_map.items() if f['acquisition']=='visible' and f['type'] in LITERAL_TYPES}
                authored=[k for k in (profile[1] if profile else []) if k in visible]
                identity_rule=author['draftRules']['identity'];category_rule=author['draftRules']['category']
                identity=[k for k in authored if k in identity_rule['profilePropertyIds'] or any(k.endswith(s) for s in identity_rule['profileIdSuffixes'])]
                category=[k for k in authored if any(k.endswith(s) for s in category_rule['profileIdSuffixes']) and k not in identity]
                target_indices=[i for i,item in enumerate(target['components']) if item['id']==c['id']]
                if len(target_indices)!=1:raise ValueError('Unknown target component '+ident)
                target_ci=target_indices[0]
                base='/'+pointer(gid)+'/components/'+str(ci)
                ev=[evidence('exact-component-contract-v1',[], 'Existing exact component and property domains; no new judgment semantics.',path,base),evidence('pinned-component-material-v1',[], 'Existing source component description and official source_refs, not a photo or saved output.',target_path,'/'+str(ti)+'/components/'+str(target_ci))]
                if identity:ev.extend([evidence(identity_rule['id'],identity,identity_rule['reason'],author_path,'/draftRules/identity'),evidence(identity_rule['id'],identity,'Authored visible profile fields; order follows the existing profile.',profile_path,line=profile[0])])
                if category:ev.extend([evidence(category_rule['id'],category,category_rule['reason'],author_path,'/draftRules/category'),evidence(category_rule['id'],category,'Authored visible profile fields; text alone is not a classification rule.',profile_path,line=profile[0])])
                override=overrides.get((gid,c['id']));applicability=None
                if override:
                    oi,o=override;identity=o['identityPropertyIds'];category=o['categoryPropertyIds'];applicability=o.get('propertyApplicability')
                    # Explicit authoring replaces the draft, including its evidence and priority.
                    ev=ev[:2]+[evidence('explicit-user-invariant-20261117',identity+category,o['provenance']['reason'],author_path,'/components/'+str(oi))]
                for ids in [identity,category]:
                    if len(set(ids))!=len(ids) or any(k not in visible for k in ids):raise ValueError('Invalid visible display property '+ident)
                if set(identity)&set(category):raise ValueError('Identity/category overlap '+ident)
                for rule in (applicability or {}).get('nonApplicableWhen',[]):
                    f=visible.get(rule['propertyId'])
                    if not f or not rule['values'] or not rule['propertyIds'] or any(k not in visible for k in rule['propertyIds']):raise ValueError('Invalid display applicability '+ident)
                    for v in rule['values']:
                        if type(v) not in (str,int,float,bool):raise ValueError('Nonliteral discriminator')
                        if f['type']=='text' and type(v)!=str or f['type']=='integer' and type(v)!=int or f['type']=='boolean' and type(v)!=bool or f['type']=='enum' and v not in [o['value'] for o in f['options']]:raise ValueError('Discriminator domain mismatch '+ident)
                reasons=[]
                if not identity:reasons.append('identity: generic base printedName is not an authored identity declaration; no supported explicit profile identifier.' if 'printedName' in visible and 'printedName' not in authored else 'identity: no authored visible name/identifier mapping; color, quantity, category and general text are not identity evidence.')
                if not category:reasons.append('category: no authored visible Type-field declaration; no category inferred from generic text or component name.')
                if not applicability:reasons.append('subtype: no exact discriminator-literal exclusion declaration; fields remain applicable/unknown.')
                row={'componentId':c['id'],'identityPropertyIds':identity,'categoryPropertyIds':category,**({'propertyApplicability':applicability} if applicability else {}),'status':'explicit' if override else 'draft' if identity or category else 'undeclared','evidence':ev,'undeclaredReasons':reasons}
                components.append(row);rows.append({'gameId':gid,**{k:v for k,v in row.items() if k!='evidence'},'ruleIds':list(dict.fromkeys(e['ruleId'] for e in ev))})
            games.append({'version':'component-presentation-v1','packId':d['runtimePackId'],'packVersion':d['packVersion'],'gameId':gid,'editionId':d['editionId'],'sourceSHA':d['sourceSHA'],'schema':d['schema'],'components':components})
    if len(seen)!=117 or len(rows)!=421:raise ValueError('Expected exact117 games/421 common components')
    if set(overrides)-{(r['gameId'],r['componentId']) for r in rows}:raise ValueError('Unknown explicit declaration')
    games.sort(key=lambda g:g['gameId']);rows.sort(key=lambda r:(r['gameId'],r['componentId']))
    artifact={'version':'component-presentations-v1','games':games,'inputs':[{'file':f,'sha256':h} for f,h in sorted(inputs.items())]}
    counts={'games':len(games),'components':len(rows),'identityDeclared':sum(bool(r['identityPropertyIds']) for r in rows),'categoryDeclared':sum(bool(r['categoryPropertyIds']) for r in rows),'subtypeDeclared':sum('propertyApplicability' in r for r in rows),'status':{s:sum(r['status']==s for r in rows) for s in ['explicit','draft','undeclared']}}
    counts['gamesWithIdentityUndeclared']=sum(any(not c['identityPropertyIds'] for c in g['components']) for g in games)
    counts['fullyUndeclaredGames']=sum(all(c['status']=='undeclared' for c in g['components']) for g in games)
    counts['gamesWithUndeclaredComponents']=sum(any(c['status']=='undeclared' for c in g['components']) for g in games)
    report_value={'version':'component-presentation-draft-report-v1','counts':counts,'rules':author['draftRules'],'rows':rows,'identityUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if not r['identityPropertyIds']],'categoryUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if not r['categoryPropertyIds']],'subtypeUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if 'propertyApplicability' not in r],'identityUndeclaredGames':[g['gameId'] for g in games if any(not c['identityPropertyIds'] for c in g['components'])],'fullyUndeclaredGames':[g['gameId'] for g in games if all(c['status']=='undeclared' for c in g['components'])],'note':'Conservative display-only draft, not reviewed rule completeness or reading accuracy. User invariants are explicit authoring; unknown subtype is never inferred.'}
    for p,v in [(output,artifact),(report,report_value)]:p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
    return counts
