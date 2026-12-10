export const LOC={GROUNDED:'GROUNDED',TAKEOFF:'TAKEOFF',FLIGHT:'FLIGHT',GLIDE:'GLIDE',DIVE:'DIVE',LANDING:'LANDING'};
export function locomotionFromState(s,prev){
  if(s.landingAssist>0) return LOC.LANDING;
  if(s.grounded) return s.speed>3?LOC.TAKEOFF:LOC.GROUNDED;
  if(s.diving) return LOC.DIVE;
  if(s.speed>0 && s.throttle<0.25) return LOC.GLIDE;
  return LOC.FLIGHT;
}
