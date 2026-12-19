const PROFILES = Object.freeze({
 horse:Object.freeze({acceleration:11.8,maxSpeed:19.5,turnRate:.56,collisionRadius:1.12,walkSpeed:.45,runSpeed:7.2,strideRate:7.4,strideAmplitude:.48,footstepIntervalMs:330,footstepFrequencyHz:94}),
 ostrich:Object.freeze({acceleration:15.2,maxSpeed:26,turnRate:.72,collisionRadius:.96,walkSpeed:.5,runSpeed:7.8,strideRate:9.2,strideAmplitude:.62,footstepIntervalMs:245,footstepFrequencyHz:148})
});
export function getCoastlineMountProfile(kind){return PROFILES[String(kind||'').toLowerCase()]||null}
export function getCoastlineMountGait(kind,speed){const p=getCoastlineMountProfile(kind);if(!p)return null;const v=Math.abs(Number(speed)||0),state=v<p.walkSpeed?'idle':v<p.runSpeed?'walk':'run';return{state,moving:state!=='idle',rate:p.strideRate*(state==='run'?1.38:state==='walk'?.78:.16),amplitude:state==='run'?p.strideAmplitude:state==='walk'?p.strideAmplitude*.56:.025}}
export function getCoastlineAnimalAudioProfile(kind,speed){const p=getCoastlineMountProfile(kind);if(!p)return null;const v=Math.abs(Number(speed)||0);return{engine:false,footsteps:v>.65,intervalMs:p.footstepIntervalMs/Math.max(.72,Math.min(1.65,v/5)),frequencyHz:p.footstepFrequencyHz+Math.min(v,20)*1.8,gain:Math.min(.035,.014+v*.0011)}}
export function isCoastlineVehicleEngineAudioAllowed(vehicle){return Boolean(vehicle&&vehicle.isMount!==true&&!getCoastlineMountProfile(vehicle.kind))}
