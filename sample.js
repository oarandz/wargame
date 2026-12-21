// An invented match for the spectator preview. Every call gives the viewer its own copy.
window.territorySample = () => {
  'use strict';
  const generation = 28640;
  const nations = [
    // Name, colour, land, tech, tanks, missiles, warheads, bombers, carriers, output, research
    ['Neris',   '#18baa5', 11280, 83, 18, 26, 2, 6, 2, 214, 15620],
    ['Veyra',   '#f56564', 10250, 76, 22, 12, 1, 5, 1, 237, 14290],
    ['Caldria', '#eeb434',  8530, 92, 11, 19, 3, 4, 2, 175, 18680],
    ['Orlin',   '#5597f8',  8140, 73, 14, 13, 1, 7, 1, 205, 13210],
    ['Issen',   '#ad81f1',  6350, 70, 13,  8, 0, 3, 1, 150, 10980],
    ['Talven',  '#80bf40',  5260, 61,  8, 10, 0, 2, 1, 114,  9220],
    ['Morra',   '#eb71ac',  4540, 65,  7,  5, 0, 3, 0,  93, 10720],
    ['Skeld',   '#ed8846',  3220, 48,  4,  3, 0, 1, 0,  61,  7570]
  ];
  const teams = nations.map(([name,color,tiles,tech,tanks,missiles,nukes],id) =>
    ({id,name,color,tiles,tech,tanks,missiles,nukes,alive:true}));
  const sum = key => teams.reduce((total,team) => total + team[key],0);
  const fmt = n => n.toLocaleString('en-US');
  const facts = rows => rows.map(([key,value]) => [key,typeof value==='number' ? fmt(value) : value]);

  const cabinets = [
    ['Harbour council','Pragmatic and protective of trade. Keeps promises to those who keep the sea lanes open.',
      'Reopen Lantern Bridge','Our engineers can mend the line before the next convoy. We need both banks quiet for one crossing.',
      'Guard the west bank without advancing.','Let Skeld inspect the first train.',28635],
    ['Eastern command','Quick to mobilise. Treats unannounced movements near the eastern hills as threats.',
      'Hold the east bank','Neris gained ground under the last truce. The tanks must leave the bridge before we lift the barrier.',
      'Keep reserves behind the tollhouse.','Ask Orlin to cover the estuary.',28628],
    ['Academy senate','Bargains with inventions and freight. Will risk a battle to defend a longstanding partner.',
      'Supply Neris by sea','The bridge is closed, but the southern channel is clear. Ship the next load before the tide turns.',
      'Deliver steel to West Quay.','Keep the laboratory district out of range.',28618],
    ['Council of shipwrights','Values independence and a deep harbour. Reluctant to commit forces far from home.',
      'Secure the dry docks','The docks at Greyhaven supply both fleets. Sending our last carrier north could cost us the port.',
      'Rebuild the outer breakwater.','Offer Veyra equipment in place of ships.',28611],
    ['Coastal assembly','Fights on familiar ground and will trade a military advantage for the return of its towns.',
      'Recover Greyhaven','The rail cut has isolated the garrison. We have a narrow window to take the harbour back.',
      'Move armour along the southern road.','Ask Morra for cover over the docks.',28598],
    ['Guild of miners','Slow to anger and wary of debt. Gives old trading partners first refusal on ore.',
      'Return to the quarries','The ceasefire gives us time to repair the branch line and clear the backlog at Slate Ridge.',
      'Stand down the island patrol.','Honour the ore agreement with Caldria.',28608],
    ['River parliament','Loyal to small neighbours. Prefers a public pledge over a secret bargain.',
      'Protect the southern crossing','Issen needs a shield over the docks. We can send aircraft without leaving the valley exposed.',
      'Transfer two bombers to Issen.','Keep our own airfield supplied.',28602],
    ['Island delegates','A patient mediator with a small army. Negotiates safe passage for crews on both sides.',
      'Broker a crossing','Neither side trusts the other’s cargo list. We can inspect the train and ride with it.',
      'Send two observers to Lantern Bridge.','Keep Talven’s patrols out of the narrows.',28637]
  ];
  const leaders = cabinets.map(([leader,temperament,policy,rationale,,,gen],team) =>
    ({team,leader,temperament,policy,rationale,gen,source:'Sample cabinet'}));
  const politics = [
    [26310,[23,38,16,15,8],[41,13,89,0,26,78]],
    [27120,[46,18,9,22,5],[86,65,40,72,58,24]],
    [23220,[12,21,43,9,15],[24,8,94,0,12,91]],
    [25340,[25,39,12,18,6],[67,42,64,0,73,38]],
    [27480,[29,14,10,34,13],[48,23,79,0,28,70]],
    [24540,[14,42,19,8,17],[19,15,85,0,28,47]],
    [25160,[14,18,36,11,21],[22,19,82,0,30,83]],
    [26840,[9,17,18,14,42],[8,4,96,0,14,76]]
  ];
  const countries = politics.map(([since,factions,reputation],team) => ({
    team,since,factions,reputation,leader:factions.indexOf(Math.max(...factions)),
    intentions:cabinets[team].slice(4,6)
  }));
  const civil = [
    // Capital, population, towns, materials, factories, power, rail lines, queue, labs, points, project
    ['Maren',   9340,8,492,7,6,2,4,8,114,'Missile accuracy'],
    ['Ostra',   8660,7,217,8,6,3,7,7, 68,'Tank armour'],
    ['Meridia', 7460,7,653,6,5,2,2,9,178,'Air defence'],
    ['Bellport',7020,6,246,7,5,3,5,6, 71,'Bomber armour'],
    ['Tirren',  5830,5,153,5,4,2,3,5, 87,'Tank firepower'],
    ['Dorven',  4520,4,721,4,3,2,2,4, 44,'Power stations'],
    ['Eldin',   3910,4,336,3,3,1,2,6,103,'Missile range'],
    ['Skar',    2970,3,158,3,2,2,1,3, 32,'Air defence']
  ];
  const character = [
    ['Defender · Holds ground at crossings.','Nearest territory · Pushes along the river.','Loyal · Sends aid to allies early.'],
    ['Hawk · Mobilises before talks break down.','Military · Targets enemy strongholds.','Proud · Remembers broken promises.'],
    ['Mediator · Prefers a negotiated exit.','Industrial · Disrupts enemy supplies.','Generous · Shares research and equipment.'],
    ['Expansionist · Contests valuable ports.','Industrial · Strikes factories first.','Independent · Keeps a reserve at home.'],
    ['Defender · Fights for lost settlements.','Nearest territory · Advances in short steps.','Resolute · Holds out for a better settlement.'],
    ['Cautious · Waits for a clear advantage.','Military · Keeps enemy armour at a distance.','Practical · Trades before taking sides.'],
    ['Guardian · Responds to an ally in danger.','Military · Covers friendly advances.','Loyal · Prefers lasting pacts.'],
    ['Pacifist · Never starts a war.','Nearest territory · Defends local roads.','Diplomatic · Tries to repair trust.']
  ];
  const profiles = teams.map(({id:team,tanks,missiles,nukes}) => {
    const [capital,population,towns,stocks,factories,power,lines,queue,labs,points,project] = civil[team];
    const [war,doctrine,trait] = character[team];
    const [bombers,carriers,production,work] = nations[team].slice(7);
    return {
      team,
      identity:facts([['War personality',war],['Battle doctrine',doctrine],['National character',trait],
        ['Current priority',leaders[team].policy]]),
      society:facts([['Capital',capital],['Population',population],['Settlements',towns],['Parks',towns+labs]]),
      industry:facts([['Material stocks',stocks],['Factories',factories],['Power stations',power],
        ['Rail lines',lines],['Waiting deliveries',queue],['Equipment produced',production]]),
      forces:facts([['Tanks',tanks],['Bombers',bombers],['Aircraft carriers',carriers],
        ['Stored missiles',missiles],['Nuclear warheads',nukes],['Military complexes',Math.ceil(tanks/2)+1]]),
      research:facts([['Current project',project],['Laboratories',labs],['Unspent points',points],['Research output',work]])
    };
  });

  // Each tie has a shared history and two independent private assessments.
  const ties = [
    [0,1,'A missile hit the west rail yard during talks.',
      [2,3,1,0,-1,-2,-3,-3,-4,-6,-7,-8,-9],28624,
      [71,35,7,22,'Open the crossing under neutral supervision. Keep armour in reserve.',
        [28624,'The west yard was hit after our engineers marked the line.'],[28270,'A nuclear strike destroyed the old ferry terminal.']],
      [65,61,14,33,'Insist on a tank withdrawal before the first inspection.',
        [28576,'Six tanks moved up to the tollhouse.'],[27960,'A relief convoy carried military parts.']]],
    [0,2,'Caldria sent steel to the damaged rail yard.',
      [1,2,2,4,5,6,5,7,7,8,8,8,9],28614,
      [8,96,95,67,'Keep West Quay open for the second shipment.'],
      [16,82,90,42,'Ask the harbour council to escort the next convoy.']],
    [0,3,'Orlin supplied engines to Veyra despite a protest.',
      [2,2,1,1,0,1,1,0,-1,-1,-2,-2,-3],28546,
      [53,46,25,11,'Ask Orlin to stop the next shipment.',[28546,'Engines were unloaded upriver at Ostra.']],
      [39,52,30,24,'Keep our freighters clear of Neris patrols.']],
    [0,4,'Issen reopened the southern channel.',
      [0,0,1,2,2,1,0,1,1,2,1,2,3],28549,
      [12,75,69,26,'Offer spare rails for the coastal line.'],
      [31,84,74,59,'Seek a delivery of spare parts before the harbour attack.']],
    [0,7,'Skeld volunteered observers for the bridge.',
      [0,1,1,1,2,2,1,2,1,1,2,2,3],28631,
      [4,83,86,19,'Invite the observers to inspect both trains.'],
      [26,67,56,31,'Confirm no military freight is on board.']],
    [1,2,'Caldria joined the fighting on the river.',
      [3,2,3,1,1,0,1,0,-1,-2,-3,-4,-6],28606,
      [77,70,9,16,'Move the last reserves out of range of the southern coast.',
        [28606,'Caldria struck an ammunition store.'],[28370,'The senate intervened on behalf of Neris.']],
      [49,32,8,4,'Demand a halt to attacks on the river terminals.',
        [28582,'A raid damaged our escort ships.'],[28270,'The nuclear blast reached the edge of our coast.']]],
    [1,3,'Orlin delivered a shipment of replacement engines.',
      [3,4,4,5,4,6,6,7,7,8,7,7,8],28546,
      [21,82,81,71,'Request cover at the mouth of the river.'],
      [39,69,65,49,'Offer missiles in place of our carrier.']],
    [1,5,'Talven imposed an embargo on ore exports.',
      [0,-1,0,0,1,2,2,1,0,1,0,-1,-2],28505,
      [11,40,31,64,'Find a second ore supplier.',[28505,'The mines stopped exports without notice.']],
      [63,37,16,12,'Keep the embargo until the ferry crews are safe.']],
    [1,7,'Skeld offered to check the manifest independently.',
      [1,0,0,1,2,1,0,-1,0,-1,-1,0,1],28636,
      [5,68,59,19,'Let Skeld inspect the first train if the tanks withdraw.'],
      [70,49,39,16,'Ask for a written guarantee of passage.',[28624,'The strike endangered our inspection crew.']]],
    [2,4,'The two navies agreed to share tide reports.',
      [0,0,1,2,1,1,1,2,2,2,3,2,3],28456,
      [14,63,68,15,'Request safe passage for our steel shipment.'],
      [20,78,75,36,'Send the harbour survey to the senate.']],
    [2,5,'Talven renewed its ore contract with the senate.',
      [1,1,2,2,3,4,5,4,6,7,7,6,7],28608,
      [7,81,92,73,'Exchange drill plans for the next three shipments.'],
      [12,90,89,68,'Ask for laboratory support at Slate Ridge.']],
    [2,6,'A laboratory exchange brought the two capitals closer.',
      [0,0,0,1,2,2,1,0,1,1,2,2,3],28584,
      [9,70,64,15,'Share the new airframe design.'],
      [17,89,77,46,'Invite a second delegation from the academy.']],
    [3,4,'Fighting resumed at the Greyhaven dry docks.',
      [1,0,-1,-2,-1,-3,-4,-5,-6,-7,-6,-6,-7],28592,
      [41,58,18,22,'Protect the dock gates while the carrier refuels.',[28592,'Issen severed the harbour railway.']],
      [65,33,7,28,'Retake the isolated ferry road.',[28488,'Orlin seized the dry docks.'],[28341,'The outer defences were bombed.']]],
    [3,6,'Morra promised air cover to Issen.',
      [2,2,2,1,0,1,0,-1,-1,-2,-2,-2,-3],28602,
      [28,43,24,12,'Ask the parliament to keep its aircraft grounded.',[28602,'Morra pledged bombers to Issen.']],
      [67,41,23,17,'Keep the road open for Issen’s supply crews.']],
    [3,7,'Skeld declined a request for military access.',
      [0,1,1,1,0,0,1,0,0,0,1,1,0],28499,
      [7,48,52,14,'Use the outer channel for now.'],
      [36,55,50,27,'Allow unarmed merchant ships through the narrows.']],
    [4,6,'The parliament committed two bombers to the defence of Greyhaven.',
      [2,3,2,4,4,5,6,5,5,4,5,5,6],28602,
      [11,82,87,67,'Reserve space on the southern runway for Morra.'],
      [14,84,80,40,'Send relief crews with the aircraft.']],
    [5,6,'The guild approved a new river route.',
      [0,1,0,0,1,0,0,1,1,1,2,1,2],28510,
      [9,56,65,40,'Schedule a trial load of stone.'],
      [13,60,68,29,'Repair the towpath before the next delivery.']],
    [5,7,'Both sides accepted a ceasefire at Slate Ridge.',
      [1,0,-1,-1,-2,-2,-3,-4,-5,-6,-5,-4,-1],28601,
      [22,58,42,25,'Watch the western shore until Skeld leaves.',[28458,'Patrols blocked the quarry ferry.']],
      [47,51,40,31,'Confirm Talven withdrew its tanks.',[28581,'Tanks approached the narrows after talks began.']]]
  ];
  const pairs = ties.map(([a,b,reason,path,at]) => ({a,b,reason,score:path[path.length-1],at}));
  const assessments = [];
  for (const [a,b,,,,left,right] of ties) {
    for (const [team,other,[fear,respect,trust,dependency,plan,...grievances]] of [[a,b,left],[b,a,right]]) {
      assessments.push({team,other,fear,respect,trust,dependency,plan,grievances});
    }
  }
  let network = '';
  for (let a=0; a<teams.length; a++) {
    for (let b=a+1; b<teams.length; b++) {
      const pair = pairs.find(p => p.a===a && p.b===b);
      network += '0123456789ABCDEFGHIJKL'[pair ? pair.score+11 : 0];
    }
  }
  const wars = pairs.filter(p => p.score < -3).map(p => [p.a,p.b]);
  const alliances = pairs.filter(p => p.score > 3).map(p => [p.a,p.b]);
  const conflicts = [
    ['war',0,1,'26,440','Control of Lantern Bridge'],
    ['war',1,2,'28,370','Safety of the southern channel'],
    ['war',3,4,'25,340','Possession of Greyhaven'],
    ['ceasefire',5,7,'28,601','Withdrawal from Slate Ridge']
  ].map(([kind,a,b,start,objective]) => ({kind,a,b,facts:[['Since','Gen '+start],['Objective',objective]]}));
  const treaties = [
    [0,2,'Joint command','A shipment of 140 steel reached West Quay.'],
    [1,3,'Strategic allies','Replacement engines arrived in Ostra.'],
    [2,5,'Defence pact','The guild pledged three loads of ore.'],
    [4,6,'Defence pact','Morra pledged two bombers.']
  ].map(([a,b,level,aid]) => ({a,b,facts:[['Cooperation',level],['Recent aid',aid]]}));

  // Incidents are given in chronological order. Publish the most recent first.
  const anger = (a,b,log) => {
    let last=0,level=0;
    const cool = gen => Math.max(0,level-Math.floor((gen-last)/32));
    const incidents = log.map(([gen,kind,distance,count,increase]) => {
      const before = cool(gen);
      level = Math.min(100,before+increase);
      last = gen;
      return [gen,kind,distance,count,before,level];
    });
    return [a,b,cool(generation),incidents.reverse()];
  };
  const rows = [
    anger(0,1,[[27730,4,1,5,19],[28094,2,0,0,17],[28270,0,0,0,50],[28540,5,-1,4,14],[28624,1,0,0,20]]),
    anger(1,0,[[27960,5,-1,8,26],[28210,1,0,0,22],[28405,2,2,0,17],[28576,4,1,6,25],[28607,4,0,2,14]]),
    anger(4,3,[[28042,5,-1,6,25],[28341,2,0,0,22],[28488,4,0,7,32],[28563,1,1,0,17]]),
    anger(2,1,[[28270,0,2,0,42],[28421,5,-1,5,16],[28582,2,0,0,22]]),
    anger(1,2,[[28370,5,-1,1,26],[28522,4,3,3,17],[28606,1,0,0,22]]),
    anger(3,4,[[28411,1,1,0,19],[28592,3,0,0,23]]),
    anger(7,5,[[28280,5,-1,6,21],[28581,4,2,3,19]]),
    anger(0,3,[[28546,5,-1,1,26]]),
    anger(3,6,[[28602,5,-1,1,23]]),
    anger(1,5,[[28505,5,-1,3,23]]),
    anger(5,7,[[28458,5,-1,9,18]]),
    anger(7,1,[[28624,1,6,0,12]])
  ];

  const dispatches = [
    [28636,'peace','Skeld offers to inspect both trains stranded at Lantern Bridge.'],
    [28624,'battle','A Veyran missile hits the west rail yard while crossing talks are under way.'],
    [28614,'aid','Caldria delivers 140 steel to Neris by sea. The first repair crews reach West Quay.'],
    [28606,'battle','Caldria destroys an ammunition store on the east bank.'],
    [28602,'aid','Morra pledges two bombers to help Issen retake Greyhaven.'],
    [28601,'ceasefire','Talven and Skeld agree to withdraw from Slate Ridge.'],
    [28592,'battle','Issen cuts the railway between Bellport and the occupied dry docks.'],
    [28584,'research','A joint laboratory opens in Eldin. Morra reaches T65.'],
    [28576,'preparation','Neris moves six tanks to the tollhouse at Lantern Bridge.'],
    [28549,'recovery','Issen reopens the southern shipping channel.'],
    [28546,'aid','Orlin unloads replacement engines in Ostra despite protests from Neris.'],
    [28505,'objective','Talven suspends ore exports to Veyra.'],
    [28488,'capture','Orlin takes the dry docks at Greyhaven after a landing on the outer quay.'],
    [28470,'research','Caldria reaches T92 and leads the research standings.'],
    [28370,'war','Caldria joins Neris in the war against Veyra.'],
    [28341,'bombing','Orlin strikes the defences outside Greyhaven.'],
    [28270,'battle','Veyra launches a nuclear strike against the ferry terminal near West Quay.'],
    [28110,'construction','Neris completes its second rail loop at Maren.'],
    [27960,'espionage','Veyra finds tank parts aboard a relief train crossing Lantern Bridge.'],
    [27546,'milestone','Neris overtakes Veyra in territory held.'],
    [26440,'war','Veyra closes Lantern Bridge and declares war on Neris.'],
    [25340,'war','The Greyhaven dispute turns to war between Orlin and Issen.'],
    [23800,'alliance','Neris and Caldria sign a mutual defence treaty.']
  ].map(([gen,type,text]) => ({gen,type,text}));

  const entries = [];
  const entry = (gen,team,other,kind,title,text) => entries.push({
    gen,team,other,kind,title,text,source:kind==='outcome'?'World events':'Sample cabinet'
  });
  const note = (gen,team,title,text) => entry(gen,team,-1,'journal',title,text);
  const say = (gen,team,other,text) => entry(gen,team,other,'message','',text);
  const result = (gen,team,other,title,text) => entry(gen,team,other,'outcome',title,text);
  say(27941,0,1,'We have a relief train for the west bank. Let the crew cross before the river rises.');
  say(27960,1,0,'Your third wagon is full of tank parts. Tell me which hospital ordered those.');
  result(27965,1,0,'Crossing refused','Veyra stops the convoy and closes the inspection gate.');
  note(27968,0,'The manifest','Our quartermaster added the parts after the papers were signed. Admit it now or lose every future crossing.');
  say(27981,0,1,'You’re right about the third wagon. We’ll detach it here. The rest is exactly what we declared.');
  say(28190,1,0,'Clear the ferry terminal. Our warning is final.');
  result(28270,0,1,'Nuclear strike','The terminal at West Quay is destroyed. Both trains turn back.');
  say(28279,0,1,'That was the only other way across. What do you expect us to do with the bridge shut too?');
  say(28290,0,2,'The terminal is gone. Can your ships still reach us from the south?');
  say(28302,2,0,'Yes. Keep a berth open for us and send your engineers to the quay.');
  say(28327,2,1,'Withdraw the launch crews from the river. Our own coast is inside your blast radius.');
  say(28349,1,2,'Move your ships out of the channel. We will make no exceptions for an armed convoy.');
  result(28370,2,1,'War declared','Caldria joins the fight on the side of Neris.');
  note(28376,2,'Price of intervention','Our pledge means little if a ferry can disappear in sight of our own coast and we do nothing.');
  say(28409,4,3,'The harbour pilots are still inside the breakwater. Let them sail out.');
  say(28439,3,4,'One tug may leave under a white flag. The docks stay closed.');
  result(28488,3,4,'Port captured','Orlin takes the dry docks at Greyhaven.');
  note(28491,3,'A narrow hold','We have the cranes, but the garrison depends on a single stretch of railway.');
  say(28499,7,3,'Only merchant ships can use the narrows. Your carrier must go around.');
  say(28505,5,1,'No more ore until the ferry crews are safe. Find another supplier.');
  say(28513,1,3,'We need engines now. Can you spare a second shipment?');
  say(28524,3,1,'A freighter has already left Bellport. Our last carrier stays here.');
  note(28526,1,'Counting the cost','Talven has cut off the mines. We have enough to keep the bridge closed, but a long blockade will hurt us first.');
  say(28534,4,6,'If we cut the railway, can you cover the road from the south?');
  say(28542,6,4,'Set aside two hangar bays. I’ll take the request to parliament.');
  say(28546,0,3,'Those engines will be at the bridge by morning. We will remember who sent them.');
  say(28549,4,0,'The southern channel is open again. Keep your freighters close to the green buoys.');
  say(28562,2,5,'We can send the new drill plans if you can guarantee us three loads of ore.');
  say(28568,7,5,'If you pull back from Slate Ridge, our patrol will leave the ferry alone.');
  say(28576,1,0,'Six tanks at the tollhouse. Is that what you call a repair crew?');
  say(28581,5,7,'Withdraw the patrol first. Our drivers have orders to stop short of the water.');
  note(28584,4,'The southern road','The harbour railway runs across one narrow causeway. Cut there and we can take back the docks without flattening the town.');
  note(28589,7,'A chance to mediate','The patrol can watch the strait from home. We have more to gain by putting our observers on the bridge.');
  say(28593,0,1,'Two trains are waiting. Give us one safe crossing and the tanks will go back.');
  result(28601,5,7,'Ceasefire agreed','Talven begins withdrawing as the last Skeld patrol sails home.');
  say(28602,6,4,'The vote passed by one. Two bombers are yours for the harbour operation.');
  say(28604,3,6,'Send those aircraft and the next cargo vessel we stop may be yours.');
  say(28608,5,2,'Agreed. Our first load leaves as soon as the branch line is clear.');
  say(28610,1,3,'We need your carrier at the estuary. Their second convoy is already loading.');
  say(28614,2,0,'The steel is on the quay. Can your people start repairs before the second shipment?');
  say(28616,0,2,'They are already unloading. Keep the second ship outside the channel until we send word.');
  say(28620,1,0,'Your tanks leave first. Last time we trusted a signed manifest we found spare tracks in the wagons.');
  result(28624,0,1,'Rail yard hit','A missile damages the west yard. Both trains remain intact.');
  say(28626,0,1,'You just hit the yard. How are we meant to move either train now?');
  say(28628,1,0,'We aimed for the armour beside it. Move those tanks and let Skeld inspect the wagons.');
  say(28630,0,7,'Will your observers ride with the crew? We need witnesses on both banks.');
  say(28631,7,0,'Two of us will ride in the cab. Leave the military wagons behind.');
  say(28634,0,1,'Our tanks will pull back to the west fork. Will you hold fire while Skeld checks both trains?');
  say(28636,7,1,'Give us the key to the east gate. Our observers will seal every wagon and hand you the list.');
  say(28639,1,0,'Show us an empty tollhouse. Then we open the gate for one train.');
  for (const {team,gen,policy,rationale} of leaders) note(gen,team,policy,rationale);
  note(28532,5,'The ore backlog','There is enough ore for three trains at the ridge. The branch line comes before another factory.');
  note(28540,6,'A costly promise','The pilots know the coast. It is the return flight, with no spare runway, that worries us.');
  entries.sort((a,b) => b.gen-a.gen);

  // Fixed checkpoints keep every graph in step with the reports and the standings.
  const land = [
    [6600,7340, 7660, 8250,8100,8840,9390,9690,10210,10820,11410],
    [7940,8500, 9030, 9540,9870,9700,9870,10840,10650,10400,10310],
    [5230,5520, 6170, 6470,7250,7430,7710,7840,8380,8440,8450],
    [5390,6150, 6320, 6050,6810,7320,7110,7650,7280,7910,8060],
    [4570,4890, 5560, 5980,6940,6590,6970,6520,6970,6630,6440],
    [3830,4130, 4230, 4360,4680,5030,5450,5340,5200,5260,5260],
    [2950,3240, 3450, 3820,3900,4000,4190,4400,4440,4510,4540],
    [2340,2430, 2790, 2860,2890,3050,3090,3210,3350,3220,3220]
  ];
  const landSteps = [0,3,6,9,12,15,18,21,25,27,29,31];
  const relationSteps = [0,3,6,9,12,15,16,19,21,24,28,30,31];
  const interpolate = (i,xs,ys) => {
    const end=xs.findIndex(n=>n>=i);
    if (end<=0) return ys[0];
    const fraction=(i-xs[end-1])/(xs[end]-xs[end-1]);
    return Math.round(ys[end-1]+fraction*(ys[end]-ys[end-1]));
  };
  const samples = Array.from({length:32},(_,i) => {
    const gen=generation-(31-i)*220;
    const scores=ties.map(([a,b,,path,at]) => {
      const n=relationSteps.findLastIndex(step=>step<=i);
      const score=gen>=at ? path[12] : path[Math.min(11,n)];
      return [a,b,score];
    });
    const history = teams.map(({id,tiles,tech,tanks,missiles,nukes}) => {
      const [bombers,carriers,production,work] = nations[id].slice(7);
      const t=i/31, left=31-i;
      const area=interpolate(i,landSteps,[...land[id],tiles]);
      const cumulative = (end,share,pace) =>
        end-Math.round(end*share*((1-t) + 0.023*Math.sin(left*pace)));
      const ripple = (frequency,phase) => Math.sin(left*frequency+phase)-Math.sin(phase)*Math.exp(-left/3);
      const forces = (end,variation) =>
        Math.max(1,Math.round(end*(0.62+0.38*t)+variation*ripple(0.54+id/17,id*1.4)));
      const armour=forces(tanks,Math.min(4,tanks/3));
      const military=armour+forces(bombers+carriers,2);
      const stores=Math.max(0,Math.round(missiles*(0.45+0.55*t)+Math.min(5,missiles/2)*ripple(0.7+id/11,id*1.23)));
      const warheads=id===1 && i>=24 && i<30 ? 2 : Math.round(nukes*Math.max(0,(i-15)/16));
      return [id,area,military,cumulative(production,0.47,0.45+id/20),
        cumulative(tech,0.31,0.29+id/22),cumulative(work,0.52,0.38+id/32),
        armour,stores,warheads];
    });
    return {gen,teams:history,scores};
  });
  const previous=samples[30];
  const gained=teams[1].tiles-previous.teams[1][1];
  return {
    version:1,status:'live',generation,map:{name:'Cobalt Sound',width:300,height:300},
    teams,wars,alliances,warCount:wars.length,allianceCount:alliances.length,events:dispatches.slice(0,8),
    detail:{
      profiles,conflicts,treaties,network,dispatches,
      since:{generation:previous.gen,facts:facts([
        ['Veyra’s territory',(gained>0?'+':'')+fmt(gained)+' tiles'],
        ['New ceasefire','Talven and Skeld'],['Allied delivery','140 steel to Neris']
      ])},
      world:facts([['Claimed land',fmt(sum('tiles'))+' tiles'],['Tanks',sum('tanks')],
        ['Stored missiles',sum('missiles')],['Nuclear warheads',sum('nukes')],
        ['Technology leader','Caldria · T92']]),
      relations:{total:pairs.length,pairs},history:{samples},
      intel:{limited:false,countries,pairs:assessments},
      anger:{limited:false,rows},boards:{enabled:true,limited:false,leaders,entries}
    }
  };
};
