"""Additive component declarations derived from existing catalogs and authored field semantics.
Never writes a readout, pack, profile, photo definition or judgment contract.
"""
from pathlib import Path
import hashlib, json, re

LITERAL_TYPES={'text','enum','integer','boolean'}
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pointer(s):return str(s).replace('~','~0').replace('/','~1')

def validate_parts(parts,visible,identity,category,ident):
    if parts is not None and not isinstance(parts,list):raise ValueError('Invalid display parts '+ident)
    seen_parts=set();seen_properties=set()
    for part in parts or []:
        if not isinstance(part,dict):raise ValueError('Invalid display part '+ident)
        if not isinstance(part.get('id'),str) or not part['id'].strip() or part['id'] in seen_parts or not isinstance(part.get('label'),str) or not part['label'].strip():raise ValueError('Invalid display part '+ident)
        seen_parts.add(part['id'])
        categories=part.get('categoryPropertyIds');numbers=part.get('numericPropertyIds')
        if not isinstance(categories,list) or not isinstance(numbers,list) or not categories+numbers or any(not isinstance(k,str) for k in categories+numbers):raise ValueError('Invalid display part membership '+ident)
        for key in categories+numbers:
            if key not in visible or key in seen_properties or key in (identity or []):raise ValueError('Invalid display part property '+ident+'/'+str(key))
            seen_properties.add(key)
        if any(key not in category for key in categories):raise ValueError('Undeclared display part category '+ident)
        if any(visible[key]['type']!='integer' for key in numbers):raise ValueError('Nonnumeric display part property '+ident)

def validate_category_colors(colors,visible,category,color_evidence,ident):
    if colors is None:return
    if not isinstance(colors,dict) or not colors:raise ValueError('Invalid category colors '+ident)
    for key,mapping in colors.items():
        field=visible.get(key)
        if key not in category or not field or field['type'] not in ('text','enum') or not isinstance(mapping,dict) or not mapping:raise ValueError('Invalid category colors property '+ident)
        proof=(color_evidence or {}).get(key,{})
        if field['type']=='text' and (proof.get('basis')!='official-material' or not isinstance(proof.get('url'),str) or not proof['url'].startswith('https://') or not proof.get('section') or set(proof.get('literals',[]))!=set(mapping)):raise ValueError('Missing category colors literal evidence '+ident)
        for literal,style in mapping.items():
            if not isinstance(literal,str) or not literal or literal.strip()!=literal or literal in ('__proto__','constructor','prototype'):raise ValueError('Invalid category colors literal '+ident)
            if field['type']=='enum' and literal not in [o['value'] for o in field['options']]:raise ValueError('Category colors enum mismatch '+ident)
            if not isinstance(style,dict) or set(style)!=set(('color','label')) or not isinstance(style.get('color'),str) or not re.fullmatch(r'#[0-9a-fA-F]{6}',style['color']) or not isinstance(style.get('label'),str) or not re.fullmatch(r'[가-힣]{1,6}',style['label']):raise ValueError('Invalid category colors style '+ident)

def validate_allowed_values(allowed,aliases,colors,visible,alias_evidence,ident):
    if allowed is not None:
        if not isinstance(allowed,dict) or not allowed:raise ValueError('Invalid allowed values '+ident)
        for key,values in allowed.items():
            field=visible.get(key)
            if not field or field['type'] not in ('text','enum') or key not in (colors or {}) or not isinstance(values,list) or not values or any(not isinstance(v,str) or not v or v.strip()!=v or v in ('__proto__','constructor','prototype') for v in values):raise ValueError('Invalid allowed values property '+ident)
            if len(set(values))!=len(values) or set(values)!=set(colors[key]):raise ValueError('Allowed values and canonical colors mismatch '+ident)
            if field['type']=='enum' and any(v not in [o['value'] for o in field['options']] for v in values):raise ValueError('Allowed values enum mismatch '+ident)
    if aliases is None:return
    if not isinstance(aliases,dict) or not aliases:raise ValueError('Invalid category color aliases '+ident)
    for key,mapping in aliases.items():
        if key not in (allowed or {}) or not isinstance(mapping,dict) or not mapping:raise ValueError('Invalid category color aliases property '+ident)
        proof=(alias_evidence or {}).get(key,{})
        if proof.get('basis')!='legacy-display-compatibility' or not re.fullmatch(r'[0-9a-f]{64}',str(proof.get('sourceSHA',''))) or set(proof.get('literals',[]))!=set(mapping):raise ValueError('Missing category color aliases evidence '+ident)
        for literal,canonical in mapping.items():
            if not isinstance(literal,str) or not literal or literal.strip()!=literal or literal in ('__proto__','constructor','prototype') or literal in colors[key] or not isinstance(canonical,str) or canonical not in colors[key]:raise ValueError('Invalid category color alias target '+ident)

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
                override=overrides.get((gid,c['id']));applicability=None;parts=None;colors=None;allowed=None;aliases=None;faces=None
                if override:
                    oi,o=override;identity=o.get('identityPropertyIds');category=o['categoryPropertyIds'];applicability=o.get('propertyApplicability');parts=o.get('parts');colors=o.get('categoryColors');allowed=o.get('allowedValues');aliases=o.get('categoryColorAliases');faces=o.get('facePresentation')
                    if 'identityPropertyIds' in o and not isinstance(identity,list):raise ValueError('Invalid identity declaration '+ident)
                elif not identity:identity=None
                for ids in [identity or [],category]:
                    if not isinstance(ids,list) or any(not isinstance(k,str) for k in ids):raise ValueError('Invalid display properties '+ident)
                    if len(set(ids))!=len(ids) or any(k not in visible for k in ids):raise ValueError('Invalid visible display property '+ident)
                if set(identity or [])&set(category):raise ValueError('Identity/category overlap '+ident)
                validate_parts(parts,visible,identity,category,ident)
                validate_category_colors(colors,visible,category,o.get('categoryColorEvidence') if override else None,ident)
                validate_allowed_values(allowed,aliases,colors,visible,o.get('categoryColorAliasEvidence') if override else None,ident)
                if faces is not None:
                    field=visible.get('face')
                    proof=o.get('facePresentationEvidence',{})
                    if not isinstance(faces,dict) or set(faces)!={'frontLabel','backLabel','showBackValues','backPropertyIds'} or faces.get('showBackValues') is not True or any(not isinstance(faces.get(k),str) or not faces[k].strip() for k in ['frontLabel','backLabel']) or not field or field['type']!='enum' or set(v['value'] for v in field['options'])!={'front','back'}:raise ValueError('Invalid face presentation '+ident)
                    if not isinstance(faces.get('backPropertyIds'),list) or not faces['backPropertyIds'] or len(set(faces['backPropertyIds']))!=len(faces['backPropertyIds']) or any(k not in visible or not visible[k].get('faceOnly') for k in faces['backPropertyIds']):raise ValueError('Invalid back display properties '+ident)
                    if proof.get('basis')!='official-material-and-explicit-side-convention' or not str(proof.get('url','')).startswith('https://') or not re.fullmatch(r'[0-9a-f]{64}',str(proof.get('sha256',''))) or not proof.get('page') or not proof.get('section') or not proof.get('frontMeans') or not proof.get('backMeans'):raise ValueError('Missing face presentation evidence '+ident)
                if override:
                    # Explicit authoring replaces the draft, including its evidence and priority.
                    ids=list(dict.fromkeys((identity or [])+category+[k for part in (parts or []) for k in part['categoryPropertyIds']+part['numericPropertyIds']]))
                    ev=ev[:2]+[evidence('explicit-user-invariant-20261117',ids,o['provenance']['reason'],author_path,'/components/'+str(oi))]
                for rule in (applicability or {}).get('nonApplicableWhen',[]):
                    if 'unconfirmedOnly' in rule and rule['unconfirmedOnly'] is not True:raise ValueError('Invalid unconfirmed display applicability '+ident)
                    f=visible.get(rule['propertyId'])
                    if not f or not rule['values'] or not rule['propertyIds'] or any(k not in visible for k in rule['propertyIds']):raise ValueError('Invalid display applicability '+ident)
                    for v in rule['values']:
                        if type(v) not in (str,int,float,bool):raise ValueError('Nonliteral discriminator')
                        if f['type']=='text' and type(v)!=str or f['type']=='integer' and type(v)!=int or f['type']=='boolean' and type(v)!=bool or f['type']=='enum' and v not in [o['value'] for o in f['options']]:raise ValueError('Discriminator domain mismatch '+ident)
                reasons=[]
                if identity is None:reasons.append('identity: generic base printedName is not an authored identity declaration; no supported explicit profile identifier.' if 'printedName' in visible and 'printedName' not in authored else 'identity: no authored visible name/identifier mapping; color, quantity, category and general text are not identity evidence.')
                if not category:reasons.append('category: no authored visible Type-field declaration; no category inferred from generic text or component name.')
                if not applicability:reasons.append('subtype: no exact discriminator-literal exclusion declaration; fields remain applicable/unknown.')
                row={'componentId':c['id'],**({'identityPropertyIds':identity} if identity is not None else {}),'categoryPropertyIds':category,**({'parts':parts} if parts else {}),**({'categoryColors':colors} if colors is not None else {}),**({'allowedValues':allowed} if allowed is not None else {}),**({'categoryColorAliases':aliases} if aliases is not None else {}),**({'facePresentation':faces} if faces is not None else {}),**({'propertyApplicability':applicability} if applicability else {}),'status':'explicit' if override else 'draft' if identity or category else 'undeclared','evidence':ev,'undeclaredReasons':reasons}
                components.append(row);rows.append({'gameId':gid,**{k:v for k,v in row.items() if k!='evidence'},'ruleIds':list(dict.fromkeys(e['ruleId'] for e in ev))})
            games.append({'version':'component-presentation-v1','packId':d['runtimePackId'],'packVersion':d['packVersion'],'gameId':gid,'editionId':d['editionId'],'sourceSHA':d['sourceSHA'],'schema':d['schema'],'components':components})
    if len(seen)!=117 or len(rows)!=434:raise ValueError('Expected exact117 games/434 common components')
    if set(overrides)-{(r['gameId'],r['componentId']) for r in rows}:raise ValueError('Unknown explicit declaration')
    games.sort(key=lambda g:g['gameId']);rows.sort(key=lambda r:(r['gameId'],r['componentId']))
    artifact={'version':'component-presentations-v1','games':games,'inputs':[{'file':f,'sha256':h} for f,h in sorted(inputs.items())]}
    counts={'games':len(games),'components':len(rows),'identityDeclared':sum('identityPropertyIds' in r for r in rows),'identityWithProperties':sum(bool(r.get('identityPropertyIds')) for r in rows),'identityNoneDeclared':sum(r.get('identityPropertyIds')==[] for r in rows),'identityUndeclared':sum('identityPropertyIds' not in r for r in rows),'categoryDeclared':sum(bool(r['categoryPropertyIds']) for r in rows),'partsDeclared':sum('parts' in r for r in rows),'subtypeDeclared':sum('propertyApplicability' in r for r in rows),'status':{s:sum(r['status']==s for r in rows) for s in ['explicit','draft','undeclared']}}
    counts['gamesWithIdentityUndeclared']=sum(any('identityPropertyIds' not in c for c in g['components']) for g in games)
    counts['fullyUndeclaredGames']=sum(all(c['status']=='undeclared' for c in g['components']) for g in games)
    counts['gamesWithUndeclaredComponents']=sum(any(c['status']=='undeclared' for c in g['components']) for g in games)
    report_value={'version':'component-presentation-draft-report-v1','counts':counts,'rules':author['draftRules'],'rows':rows,'identityUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if 'identityPropertyIds' not in r],'identityNoneDeclared':[r['gameId']+'/'+r['componentId'] for r in rows if r.get('identityPropertyIds')==[]],'categoryUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if not r['categoryPropertyIds']],'subtypeUndeclared':[r['gameId']+'/'+r['componentId'] for r in rows if 'propertyApplicability' not in r],'identityUndeclaredGames':[g['gameId'] for g in games if any('identityPropertyIds' not in c for c in g['components'])],'fullyUndeclaredGames':[g['gameId'] for g in games if all(c['status']=='undeclared' for c in g['components'])],'note':'Display-only declarations: omitted identityPropertyIds preserves legacy fallback, authored [] declares no identity, populated arrays declare identity priority. Parts are exact authored membership. Not rule completeness or reading accuracy; unknown subtype is never inferred.'}
    for p,v in [(output,artifact),(report,report_value)]:p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=False,indent=2)+'\n')
    return counts
