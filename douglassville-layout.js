// Regional layout inspired by Douglassville / Amity Township, Pennsylvania.
// Coordinates are a playable, scaled interpretation—not a survey-grade replica.
// Roads and landmarks reference the local pattern: US 422 / Benjamin Franklin Hwy,
// PA 662 (Old Swede Road), Old Philadelphia Pike, rail corridor, Schuylkill River,
// Monocacy Creek, historic Morlatton Village, and rural woodland/farmland.
export const DOUGLASSVILLE_LAYOUT = Object.freeze({
  name: 'Douglassville, Pennsylvania',
  roads: [
    { id:'monocacy-creek-road', name:'Monocacy Creek Road', kind:'rural', width:9, destinations:['Creekside Overlook','Monocacy Hill woodland'], points:[[-700,490],[-570,440],[-470,365],[-400,275],[-350,180],[-270,90],[-185,35],[-100,15]] }
  ],
  creek: { name:'Monocacy Creek', points:[[-700,520],[-600,445],[-520,365],[-455,275],[-405,190],[-350,115],[-290,70],[-220,48],[-150,42],[-90,20]] },
  river: { name:'Schuylkill River', points:[[-760,-720],[-580,-708],[-400,-718],[-220,-705],[-40,-720],[140,-708],[320,-725],[500,-714],[680,-730],[760,-720]] },
  // Discovery/POI markers are intentionally disabled while the world is being built.
  // Keep the physical environment and road network; do not advertise named discovery stops.
  landmarks: [],
  districts: [
    {id:'route-422-corridor',name:'Route 422 commercial corridor',kind:'commercial',bounds:[-240,280,-150,180]},
    {id:'historic-morlatton',name:'Morlatton historic riverfront',kind:'historic',bounds:[-500,-250,-430,-300]},
    {id:'amity-suburbs',name:'Amity residential neighborhoods',kind:'residential',bounds:[-160,260,180,520]},
    {id:'monocacy-woodland',name:'Monocacy Hill woodland',kind:'woodland',bounds:[-700,-350,300,720]},
    {id:'farm-country',name:'Berks County farm country',kind:'rural',bounds:[380,720,200,620]}
  ]
});

export function distanceToPolyline(x,z,points){
  let best=Infinity;
  for(let i=1;i<points.length;i++){
    const [ax,az]=points[i-1],[bx,bz]=points[i],dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz||1)));
    best=Math.min(best,Math.hypot(x-(ax+t*dx),z-(az+t*dz)));
  }
  return best;
}

export function nearestRegionalRoad(x,z){
  let best=null;
  for(const road of DOUGLASSVILLE_LAYOUT.roads){
    const distance=distanceToPolyline(x,z,road.points);
    if(!best||distance<best.distance)best={id:road.id,name:road.name,kind:road.kind,width:road.width,distance};
  }
  return best;
}
