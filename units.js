/* Conversione di unità. Ogni categoria ha un'unità SI di riferimento.
   Unità: [nome, fattore] → SI = valore·fattore; [nome, {inv:k}] → SI = k/valore; [nome, {to,from}] → funzione. */
(function(root){
'use strict';
const g=9.80665,ft=.3048,inch=.0254,yd=.9144,mi=1609.344,lb=.45359237,oz=lb/16,lbf=lb*g,slug=lbf/ft,cal=4.1868,kcal=4186.8,btu=1055.05585262,chu=btu*1.8;
const gal=.003785411784,ukgal=.00454609,bbl=42*gal,h=3600,day=86400,psi=lbf/inch**2,atm=101325,mmHg=133.322387415,hp=550*ft*lbf,cv=75*g,R=5/9,ton=2000*lb,lton=2240*lb;
const inv=k=>({inv:k}), af=(k,b)=>({to:x=>x*k+b,from:y=>(y-b)/k});
let patm=atm;
const rel=k=>({to:x=>x*k+patm,from:y=>(y-patm)/k});
const temp=[['°C',af(1,273.15)],['K',1],['°F',{to:x=>(x+459.67)*R,from:y=>y/R-459.67}],['°R',R],['°Ré',af(1.25,273.15)]];
const stress=[['Pa',1],['hPa',100],['kPa',1e3],['MPa',1e6],['GPa',1e9],['N/mm²',1e6],['bar',1e5],['mbar',100],['kgf/cm²',g*1e4],['kgf/mm²',g*1e6],['atm',atm],['psi',psi],['ksi',1e3*psi],['psf (lbf/ft²)',lbf/ft**2],['dyn/cm²',.1]];
const heat=[['J/(kg·K)',1],['kJ/(kg·K)',1e3],['J/(g·°C)',1e3],['kcal/(kg·°C)',kcal],['cal/(g·°C)',kcal],['Btu/(lb·°F)',kcal],['Chu/(lb·°C)',kcal],['kWh/(kg·K)',3.6e6],['ft·lbf/(lb·°F)',ft*g*1.8]];
const diff=[['m²/s',1],['cm²/s',1e-4],['mm²/s',1e-6],['m²/h',1/h],['ft²/s',ft*ft],['ft²/h',ft*ft/h],['in²/s',inch*inch]];
const expansion=(l,v)=>[['1/K',1],['1/°C',1],['1/°F',1.8],['1/°R',1.8],['ppm/K',1e-6],...l,...v];
const PREFIX=[['Q (quetta)',30],['R (ronna)',27],['Y (yotta)',24],['Z (zetta)',21],['E (exa)',18],['P (peta)',15],['T (tera)',12],['G (giga)',9],['M (mega)',6],['k (kilo)',3],['h (etto)',2],['da (deca)',1],['unità',0],['d (deci)',-1],['c (centi)',-2],['m (milli)',-3],['µ (micro)',-6],['n (nano)',-9],['p (pico)',-12],['f (femto)',-15],['a (atto)',-18],['z (zepto)',-21],['y (yocto)',-24],['r (ronto)',-27],['q (quecto)',-30]];
// id: [nome, unità, da, a, parole per la ricerca]
const C={
 acceleration:['Accelerazione',[['m/s²',1],['cm/s² (Gal)',.01],['g (gravità)',g],['ft/s²',ft],['in/s²',inch],['km/(h·s)',1/3.6],['mph/s',mi/h]],'m/s²','g (gravità)','acceleration'],
 angle:['Angolo',[['rad',1],['mrad',1e-3],['°',Math.PI/180],['′ (primo)',Math.PI/10800],['″ (secondo)',Math.PI/648000],['gon',Math.PI/200],['giro',2*Math.PI]],'°','rad','angle gradi'],
 area:['Area',[['m²',1],['cm²',1e-4],['mm²',1e-6],['km²',1e6],['ha',1e4],['a (ara)',100],['ft²',ft*ft],['in²',inch*inch],['yd²',yd*yd],['mi²',mi*mi],['acro',4046.8564224]],'m²','ft²','area superficie'],
 compressibility:['Comprimibilità',[['1/Pa',1],['1/kPa',1e-3],['1/MPa',1e-6],['1/bar',1e-5],['cm²/kgf',1/(g*1e4)],['1/atm',1/atm],['1/psi',1/psi]],'1/bar','1/psi','compressibility'],
 density:['Densità e volume specifico',[['kg/m³',1],['g/cm³',1e3],['kg/L',1e3],['t/m³',1e3],['g/L',1],['mg/L',1e-3],['lb/ft³',lb/ft**3],['lb/in³',lb/inch**3],['lb/gal US',lb/gal],['lb/gal UK',lb/ukgal],['°API (60 °F)',{to:x=>141.5/(x+131.5)*999.016,from:y=>141.5*999.016/y-131.5}],['m³/kg',inv(1)],['L/kg',inv(1e3)],['cm³/g',inv(1e3)],['ft³/lb',inv(lb/ft**3)],['gal US/lb',inv(lb/gal)]],'kg/m³','lb/ft³','density specific volume'],
 diffusivity:['Diffusività',diff,'m²/s','cm²/s','diffusivity'],
 charge:['Carica elettrica',[['C',1],['mC',1e-3],['µC',1e-6],['nC',1e-9],['pC',1e-12],['A·h',h],['mA·h',3.6],['F (faraday)',96485.33212],['abC',10],['statC',1/2997924580],['e (elettrone)',1.602176634e-19]],'A·h','C','electrical charge'],
 conductance:['Conduttanza elettrica',[['S',1],['kS',1e3],['mS',1e-3],['µS',1e-6],['nS',1e-9],['A/V',1],['1/Ω',1],['1/MΩ',1e-6],['abS',1e9],['statS',1/8.9875517873681764e11]],'S','mS','electrical conductance'],
 energy:['Energia e lavoro',[['J',1],['kJ',1e3],['MJ',1e6],['GJ',1e9],['Wh',h],['kWh',3.6e6],['MWh',3.6e9],['cal',cal],['kcal',kcal],['Gcal',kcal*1e6],['cal (termochimica)',4.184],['kcal (termochimica)',4184],['Btu',btu],['MMBtu',btu*1e6],['therm',btu*1e5],['Chu',chu],['tep',4.1868e10],['kgf·m',g],['ft·lbf',ft*lbf],['L·atm',atm*1e-3],['hp·h',hp*h],['CV·h',cv*h],['erg',1e-7],['eV',1.602176634e-19]],'kJ','kcal','energy work calore'],
 enthalpy:['Entalpia specifica',[['J/kg',1],['kJ/kg',1e3],['MJ/kg',1e6],['J/g',1e3],['kWh/kg',3.6e6],['kWh/t',3.6e3],['kcal/kg',kcal],['cal/g',kcal],['Gcal/t',kcal*1e3],['Btu/lb',btu/lb],['Chu/lb',chu/lb],['ft·lbf/lb',ft*g]],'kJ/kg','kcal/kg','enthalpy potere calorifico'],
 entropy:['Entropia specifica',heat,'kJ/(kg·K)','kcal/(kg·°C)','entropy'],
 force:['Forza',[['N',1],['mN',1e-3],['kN',1e3],['MN',1e6],['kgf',g],['gf',g*1e-3],['tf',g*1e3],['dyn',1e-5],['lbf',lbf],['ozf',lbf/16],['kip',1e3*lbf],['tonf US',2e3*lbf],['pdl (poundal)',lb*ft]],'N','kgf','force peso'],
 fouling:['Fattore di sporcamento',[['m²·K/W',1],['m²·K/kW',1e-3],['cm²·K/W',1e-4],['m²·h·°C/kJ',h/1e3],['m²·h·°C/kcal',h/kcal],['h·ft²·°F/Btu',h*ft*ft*R/btu],['h·ft²·°C/Chu',h*ft*ft/chu]],'m²·K/W','h·ft²·°F/Btu','fouling factor resistenza'],
 fuel:['Consumo di carburante',[['km/L',1],['L/100 km',inv(100)],['mpg US',mi/1e3/(gal*1e3)],['mpg UK',mi/1e3/(ukgal*1e3)],['mi/L',mi/1e3],['gal US/100 mi',inv(100*mi/1e3/(gal*1e3))]],'L/100 km','mpg US','fuel consumption'],
 heatcapacity:['Calore specifico',heat,'kJ/(kg·K)','kcal/(kg·°C)','heat capacity capacità termica cp'],
 heatflux:['Flusso termico',[['W/m²',1],['kW/m²',1e3],['W/cm²',1e4],['kJ/(h·m²)',1e3/h],['kcal/(h·m²)',kcal/h],['cal/(s·cm²)',cal*1e4],['Btu/(h·ft²)',btu/h/ft**2],['Btu/(s·ft²)',btu/ft**2],['Chu/(h·ft²)',chu/h/ft**2]],'kW/m²','Btu/(h·ft²)','heat flux'],
 htc:['Coefficiente di scambio termico',[['W/(m²·K)',1],['kW/(m²·K)',1e3],['W/(cm²·K)',1e4],['kJ/(h·m²·°C)',1e3/h],['kcal/(h·m²·°C)',kcal/h],['cal/(s·cm²·°C)',cal*1e4],['Btu/(h·ft²·°F)',btu/h/ft**2/R],['Btu/(s·ft²·°F)',btu/ft**2/R],['Chu/(h·ft²·°C)',chu/h/ft**2]],'W/(m²·K)','kcal/(h·m²·°C)','heat transfer coefficient U'],
 illumination:['Illuminamento',[['lx',1],['klx',1e3],['lm/cm² (phot)',1e4],['fc (foot-candle)',1/ft**2],['lm/ft²',1/ft**2],['nox',1e-3]],'lx','fc (foot-candle)','illumination luce'],
 length:['Lunghezza',[['m',1],['km',1e3],['cm',.01],['mm',1e-3],['µm',1e-6],['nm',1e-9],['Å',1e-10],['in',inch],['ft',ft],['yd',yd],['mi',mi],['mil (0,001 in)',inch*1e-3],['nmi (miglio marino)',1852]],'mm','in','length pollici piedi'],
 mass:['Massa',[['kg',1],['g',1e-3],['mg',1e-6],['µg',1e-9],['t',1e3],['kt',1e6],['lb',lb],['oz',oz],['ton US (short)',ton],['ton UK (long)',lton],['slug',slug],['grano',lb/7000],['carato',2e-4]],'kg','lb','mass peso'],
 massflow:['Portata massica',[['kg/s',1],['kg/min',1/60],['kg/h',1/h],['kg/d',1/day],['t/h',1e3/h],['t/d',1e3/day],['kt/anno (8760 h)',1e6/(8760*h)],['kt/anno (8000 h)',1e6/(8e3*h)],['g/s',1e-3],['g/min',1e-3/60],['lb/s',lb],['lb/min',lb/60],['lb/h',lb/h],['ton US/h',ton/h],['ton US/d',ton/day]],'kg/h','lb/h','mass flow rate'],
 massflux:['Flusso di massa',[['kg/(m²·s)',1],['kg/(m²·h)',1/h],['t/(m²·h)',1e3/h],['g/(cm²·s)',10],['g/(m²·s)',1e-3],['lb/(ft²·s)',lb/ft**2],['lb/(ft²·h)',lb/ft**2/h],['lb/(in²·s)',lb/inch**2]],'kg/(m²·s)','lb/(ft²·h)','mass flux'],
 inertia:['Momento d’inerzia',[['kg·m²',1],['kg·cm²',1e-4],['kg·mm²',1e-6],['g·cm²',1e-7],['kgf·m·s²',g],['lb·ft²',lb*ft*ft],['lb·in²',lb*inch*inch],['slug·ft²',slug*ft*ft],['lbf·in·s²',lbf*inch]],'kg·m²','lb·ft²','moment of inertia'],
 momentum:['Quantità di moto',[['kg·m/s',1],['N·s',1],['kg·km/h',1/3.6],['g·cm/s',1e-5],['kgf·s',g],['lb·ft/s',lb*ft],['lbf·s',lbf],['slug·ft/s',slug*ft]],'kg·m/s','lb·ft/s','momentum impulso'],
 power:['Potenza',[['W',1],['kW',1e3],['MW',1e6],['GW',1e9],['kJ/h',1e3/h],['GJ/h',1e9/h],['kcal/h',kcal/h],['Mcal/h',kcal*1e3/h],['Gcal/h',kcal*1e6/h],['kcal/s',kcal],['cal/s',cal],['Btu/h',btu/h],['MMBtu/h',btu*1e6/h],['Btu/s',btu],['Chu/h',chu/h],['CV (hp metrico)',cv],['hp (britannico)',hp],['hp (elettrico)',746],['TR (ton refrigerazione)',12e3*btu/h],['kgf·m/s',g],['ft·lbf/s',ft*lbf],['ft·lbf/min',ft*lbf/60],['erg/s',1e-7]],'kcal/h','kW','power cavalli'],
 pressure:['Pressione',[['bara',1e5],['barg',rel(1e5)],['mbar',100],['mbarg',rel(100)],['Pa',1],['Pag',rel(1)],['kPa',1e3],['kPag',rel(1e3)],['MPa',1e6],['MPag',rel(1e6)],['kgf/cm²',g*1e4],['kgf/cm² g',rel(g*1e4)],['atm',atm],['psia',psi],['psig',rel(psi)],['psf',lbf/ft**2],['mmHg',mmHg],['Torr',atm/760],['inHg',mmHg*25.4],['mH₂O',g*1e3],['mH₂O g',rel(g*1e3)],['mmH₂O',g],['mmH₂O g',rel(g)],['inH₂O',g*25.4],['inH₂O g',rel(g*25.4)],['ftH₂O',g*304.8]],'barg','psig','pressure'],
 radioactivity:['Radioattività',[['Bq',1],['kBq',1e3],['MBq',1e6],['GBq',1e9],['TBq',1e12],['Ci',3.7e10],['mCi',3.7e7],['µCi',3.7e4],['nCi',37],['pCi',.037],['Rd (rutherford)',1e6],['dpm',1/60]],'Bq','Ci','radioactivity'],
 prefix:['Prefissi SI',PREFIX.map(([n,e])=>[n,Number('1e'+e)]),'k (kilo)','unità','si prefix'],
 stress:['Tensione meccanica',stress,'MPa','ksi','stress sforzo'],
 surface:['Tensione superficiale',[['N/m',1],['mN/m',1e-3],['dyn/cm',1e-3],['J/m²',1],['kgf/m',g],['gf/cm',g*.1],['lbf/ft',lbf/ft],['lbf/in',lbf/inch]],'mN/m','lbf/ft','surface tension'],
 temperature:['Temperatura',temp,'°C','°F','temperature'],
 tempdiff:['Differenza di temperatura',[['K',1],['°C',1],['°F',R],['°R',R],['°Ré',1.25]],'°C','°F','temperature difference delta'],
 conductivity:['Conduttività termica',[['W/(m·K)',1],['kW/(m·K)',1e3],['mW/(m·K)',1e-3],['W/(cm·K)',100],['kJ/(h·m·°C)',1e3/h],['kcal/(h·m·°C)',kcal/h],['cal/(s·cm·°C)',cal*100],['Btu/(h·ft·°F)',btu/h/ft/R],['Btu·in/(h·ft²·°F)',btu*inch/h/ft**2/R],['Btu/(s·ft·°F)',btu/ft/R]],'W/(m·K)','kcal/(h·m·°C)','thermal conductivity'],
 explinear:['Dilatazione termica lineare',expansion([['µm/(m·°C)',1e-6],['mm/(m·°C)',1e-3]],[['µin/(in·°F)',1.8e-6],['in/(100 ft·°F)',inch/(100*ft)*1.8]]),'µm/(m·°C)','µin/(in·°F)','thermal expansion linear'],
 expvolume:['Dilatazione termica volumetrica',expansion([['cm³/(m³·K)',1e-6]],[['L/(m³·K)',1e-3]]),'1/K','1/°F','thermal expansion volumetric'],
 time:['Tempo',[['s',1],['ms',1e-3],['µs',1e-6],['ns',1e-9],['min',60],['h',h],['d',day],['settimana',7*day],['mese (30,4375 d)',30.4375*day],['anno (365 d)',365*day],['anno (365,25 d)',365.25*day],['anno operativo (8000 h)',8e3*h]],'h','s','time ore giorni'],
 torque:['Coppia',[['N·m',1],['kN·m',1e3],['N·cm',.01],['kgf·m',g],['kgf·cm',g*.01],['lbf·ft',lbf*ft],['lbf·in',lbf*inch],['ozf·in',lbf*inch/16],['dyn·cm',1e-7]],'N·m','lbf·ft','torque momento serraggio'],
 angularvel:['Velocità angolare',[['rad/s',1],['rad/min',1/60],['giri/min (rpm)',Math.PI/30],['giri/s (rps)',2*Math.PI],['giri/h',2*Math.PI/h],['°/s',Math.PI/180],['°/min',Math.PI/10800]],'giri/min (rpm)','rad/s','angular velocity rpm'],
 velocity:['Velocità lineare',[['m/s',1],['m/min',1/60],['m/h',1/h],['km/h',1/3.6],['cm/s',.01],['mm/s',1e-3],['ft/s',ft],['ft/min',ft/60],['ft/h',ft/h],['in/s',inch],['mph',mi/h],['nodo',1852/h]],'m/s','ft/s','linear velocity'],
 viscdyn:['Viscosità dinamica',[['Pa·s',1],['mPa·s',1e-3],['cP',1e-3],['µPa·s',1e-6],['P (poise)',.1],['kg/(m·h)',1/h],['kgf·s/m²',g],['lb/(ft·s)',lb/ft],['lb/(ft·h)',lb/ft/h],['lbf·s/ft²',lbf/ft**2],['reyn (lbf·s/in²)',psi]],'cP','lb/(ft·h)','dynamic viscosity'],
 visckin:['Viscosità cinematica',[['m²/s',1],['mm²/s',1e-6],['cSt',1e-6],['St',1e-4],...diff.slice(3)],'cSt','ft²/s','kinematic viscosity'],
 volume:['Volume',[['m³',1],['L',1e-3],['mL',1e-6],['cm³',1e-6],['mm³',1e-9],['hL',.1],['ft³',ft**3],['in³',inch**3],['yd³',yd**3],['gal US',gal],['gal UK',ukgal],['bbl (petrolio)',bbl],['qt US',gal/4],['pt US',gal/8],['fl oz US',gal/128]],'m³','ft³','volume litri galloni'],
 volflow:['Portata volumetrica',[['m³/s',1],['m³/min',1/60],['m³/h',1/h],['m³/d',1/day],['L/s',1e-3],['L/min',1e-3/60],['L/h',1e-3/h],['mL/min',1e-6/60],['gpm US',gal/60],['gpm UK',ukgal/60],['gal US/h',gal/h],['gal US/d',gal/day],['bbl/h',bbl/h],['bbl/d',bbl/day],['ft³/s',ft**3],['ft³/min (cfm)',ft**3/60],['ft³/h',ft**3/h],['MMft³/d',1e6*ft**3/day]],'m³/h','gpm US','volumetric flow rate'],
 volflux:['Flusso volumetrico',[['m³/(m²·s)',1],['m³/(m²·h)',1/h],['m³/(m²·d)',1/day],['L/(m²·s)',1e-3],['L/(m²·h)',1e-3/h],['gpm US/ft²',gal/60/ft**2],['gal US/(ft²·d)',gal/day/ft**2],['ft³/(ft²·s)',ft],['ft³/(ft²·min)',ft/60]],'m³/(m²·h)','gpm US/ft²','volumetric flux velocità superficiale membrane']
};
const unit=(c,n)=>{const u=C[c]?.[1].find(x=>x[0]===n);if(!u)throw new Error('Unità sconosciuta: '+c+' '+n);return u[1];};
const toSI=(c,n,x)=>{const u=unit(c,n);return typeof u==='number'?x*u:u.inv?u.inv/x:u.to(x);};
const fromSI=(c,n,y)=>{const u=unit(c,n);return typeof u==='number'?y/u:u.inv?u.inv/y:u.from(y);};
const api={categories:C,toSI,fromSI,isGauge:n=>typeof C.pressure[1].find(u=>u[0]===n)?.[1]==='object',convert:(c,a,b,x)=>a===b?x:fromSI(c,b,toSI(c,a,x)),setPatm:p=>{patm=p;},PATM:atm};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.aiutoUnits=api;
})(globalThis);
