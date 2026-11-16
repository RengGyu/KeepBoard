/** Free measurement only. This does not infer a face or rewrite an observation. */
export function validInputBox(b:unknown):boolean {
 if(!b||typeof b!=='object'||Array.isArray(b))return false;
 const v=b as Record<string,unknown>;
 if(!['x','y','width','height'].every(k=>typeof v[k]==='number'&&Number.isFinite(v[k])))return false;
 const {x,y,width,height}=v as Record<string,number>;
 return x>=0&&y>=0&&width>0&&height>0&&x+width<=1.00000001&&y+height<=1.00000001;
}
type Count={objects:number;known:number;unknown:number;formatInvalid:number};
const empty=():Count=>({objects:0,known:0,unknown:0,formatInvalid:0});
export function propertyMetrics(observations:readonly {face?:unknown;bbox?:unknown;properties:Record<string,{state:string;reason?:string}>}[]) {
 const frontValid=empty(),other=empty();
 for(const o of observations){const bucket=o.face==='front'&&validInputBox(o.bbox)?frontValid:other;bucket.objects++;
  for(const p of Object.values(o.properties)){if(p.state==='observed')bucket.known++;else if(p.state==='unknown'){bucket.unknown++;if(p.reason==='format-invalid')bucket.formatInvalid++;}}
 }
 const total={objects:frontValid.objects+other.objects,known:frontValid.known+other.known,unknown:frontValid.unknown+other.unknown,formatInvalid:frontValid.formatInvalid+other.formatInvalid};
 return {eligibility:'raw.face === front AND valid normalized input bbox; model observation, not independent visibility ground truth',primary:'frontValid' as const,frontValid,other,total,primaryUnknownRate:frontValid.known+frontValid.unknown?frontValid.unknown/(frontValid.known+frontValid.unknown):null};
}
