import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {pixelBoxPayload,pixelBoxPrompt,sentPhoto,sentPhotoSize} from '../server/ai/claudePixelBoxes';

const SENTENCE='Box each whole object as b:[ymin,xmin,ymax,xmax] in coordinates 0..1000 with ymin<ymax and xmin<xmax, or b:null when uncertain.';
const SIZE={width:2000,height:1000};
const request=(extra:Record<string,unknown>={}):any=>({readMode:'boxes',gameId:'any-game',allowedComponents:['units','cards'],images:[{width:2000,height:1000}],...extra});

test('pixel boxes become the ymin,xmin,ymax,xmax thousandths the decoder already reads',()=>{
 const out:any=pixelBoxPayload({v:3,items:[{k:0,b:[200,100,400,300]}]},SIZE);
 assert.deepEqual(out.items[0].b,[100,100,300,200]);
});
test('null, malformed and far outside boxes are left for the decoder; a slight overshoot is fitted to the edge',()=>{
 const out:any=pixelBoxPayload({v:3,items:[{b:null},{b:[1,2,3]},{b:['a',1,2,3]},{b:[-10,0,2010,1000]},{b:[0,0,3000,500]},null]},SIZE);
 assert.equal(out.items[0].b,null);assert.deepEqual(out.items[1].b,[1,2,3]);assert.deepEqual(out.items[2].b,['a',1,2,3]);
 assert.deepEqual(out.items[3].b,[0,0,1000,1000]);assert.equal(out.items[4].b[3],1500);assert.equal(out.items[5],null);
});
test('the request names the photo size, and keeps no thousandths sentence',()=>{
 const p=pixelBoxPrompt('before '+SENTENCE+' after',request(),SIZE);
 assert.match(p,/2000x1000 photograph/);assert.ok(!p.includes('0..1000'));assert.match(p,/before .* after/s);
});
test('an oversized photo or another reading mode is refused instead of giving shifted boxes',()=>{
 assert.throws(()=>pixelBoxPrompt(SENTENCE,request(),{width:4000,height:1000}));
 assert.throws(()=>pixelBoxPrompt(SENTENCE,request(),{width:2500,height:2000}));
 assert.throws(()=>pixelBoxPrompt(SENTENCE,request({readMode:undefined}),SIZE));
 assert.throws(()=>pixelBoxPrompt('no sentence',request(),SIZE));
});
test('grouping is asked only where the game file declares it, by tile and by kind code',()=>{
 assert.ok(!pixelBoxPrompt(SENTENCE,request(),SIZE).includes('Only for kinds'));
 const p=pixelBoxPrompt(SENTENCE,request({gameId:'twilight-imperium-4',allowedComponents:['systems','units','cards','command']}),SIZE);
 assert.match(p,/Only for kinds k=\[3,0\]/);assert.match(p,/on the same tile \(an object of kind k=2\)/);
});
test('photos beyond the limit are sent smaller with the same shape; smaller ones are untouched',()=>{
 assert.deepEqual(sentPhotoSize(1600,1200),{width:1600,height:1200});
 for(const [w,h] of [[4032,3024],[8000,1000],[2576,2576],[2236,1677],[4284,5712]]){const s=sentPhotoSize(w,h);assert.ok(Math.max(s.width,s.height)<=2576&&Math.ceil(s.width/28)*Math.ceil(s.height/28)<=4784,JSON.stringify(s));assert.ok(Math.abs(s.width/s.height-w/h)/(w/h)<0.01);}
});
test('a phone photo stored sideways is sent upright, so boxes match what the screen shows',async()=>{
 const raw=await sharp({create:{width:60,height:40,channels:3,background:'#fff'}}).jpeg().withMetadata({orientation:6}).toBuffer(),sent=await sentPhoto(raw,'image/jpeg');
 assert.deepEqual([sent.width,sent.height],[40,60]);const m=await sharp(sent.data).metadata();assert.deepEqual([m.width,m.height,m.orientation??1],[40,60,1]);
 const plain=await sharp({create:{width:60,height:40,channels:3,background:'#fff'}}).png().toBuffer(),same=await sentPhoto(plain,'image/png');assert.equal(same.data,plain);assert.equal(same.mimeType,'image/png');
});
