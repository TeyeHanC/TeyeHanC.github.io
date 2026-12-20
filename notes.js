// Research Notebook entries. Numbers come from the project reports; demos are marked as illustrations.
// topic: Algorithms · Agents · Science · Applications. src: Columbia · Ulster · Westlake · Independent ('' = collaboration).
const GH='https://github.com/TeyeHanC/';
const NOTES=[
 /* ---------- the four featured projects: rows that jump back to their chapters ---------- */
 {id:'captcha',title:'CaptchaArena',topic:'Agents',src:'',status:'ICLR 2027',go:'#captcha',
  q:'What does a dataset miss when it records only the final answer?',lead:'50,000 puzzles with verified interaction trajectories.'},
 {id:'prime',title:'PRIME',topic:'Agents',src:'Westlake',status:'Core contributor',go:'#prime',
  q:'Did the agent actually run the experiment?',lead:'I designed a 400-task benchmark for biomedical agents.'},
 {id:'eeg',title:'EEG image retrieval',topic:'Science',src:'Independent',status:'Study notes',go:'#eeg',
  q:'Can a brain response identify one image in 200?',lead:'3.2% from one trial. 16.5% after averaging 80.'},
 {id:'onlysignals',title:'OnlySignals',topic:'Applications',src:'Independent',status:'Working prototype',go:'#onlysignals',
  q:'How little of you is still you?',lead:'A remote avatar driven by five motion values.'},

 /* ---------- featured notes (rendered as their own blocks, also listed) ---------- */
 {id:'toolchain',title:'ToolChain-RL',topic:'Agents',src:'Columbia',status:'Team report · COMS 4705',
  q:'The model got 1/36. The answer was 36.',lead:'I audited 718 tool chains and grouped a 706-question dataset before splitting it.',
  body:`<p>I audited 718 tool chains, built a 706-question dataset and grouped related examples before splitting it. I compared expression trees to see where the plans went wrong.</p>
<p class="split"><b>Train 494</b><b>Development 106</b><b>Test 106</b></p>
<p>The outcome counts and the error analysis use the 106 development questions. The partial-credit conclusion uses the held-out test set.</p>
<h3>Where plans broke</h3>
<table><tr><th>Development set</th><th>Correct</th><th>Invalid or failed</th><th>Ran but answered incorrectly</th></tr>
<tr><td>Base</td><td>1</td><td>45</td><td>60</td></tr><tr><td>Supervised</td><td>9</td><td>10</td><td>87</td></tr></table>
<p>Of the 97 remaining errors, 56 involved the final operation. Only three came down to a wrong number alone.</p>
<a class="zoom" href="error_taxonomy.png" target="_blank" rel="noopener"><img src="error_taxonomy.png" alt="Development outcomes for eight policies on 106 questions. The same counts are in the table above."></a>
<h3>Did partial credit help?</h3>
<p>We gave the model credit for getting the beginning of a plan right. That separated more failed attempts by reward. Across two seeds, we found no consistent improvement in held-out execution success over continued supervision.</p>`,
  source:'Team report with Yassine Kraiem · COMS 4705, Columbia University. The report is not posted here because it includes contact details.'},

 {id:'mveks',title:'mvEKS-lite',topic:'Algorithms',src:'Independent',status:'Synthetic data',
  q:'Which camera would you trust?',lead:'A Kalman smoother that gives less weight to a view when it disagrees with the others.',
  body:`<p>I built a Kalman smoother that reduces the influence of a camera when its observation disagrees with the others. On synthetic four-camera data, the error on corrupted frames averaged 2.58 mm across ten seeds.</p>
<p>The four cameras are calibrated and the data are simulated. I wrote it independently to understand one idea from Lightning Pose 3D; it is not a reproduction of that pipeline.</p>`,
  demo:'mveks',source:'results/summary.md · mean over 10 seeds',repo:'mveks-lite'},

 /* ---------- Algorithms ---------- */
 {id:'d131',title:'D131 · Can the standard recipe learn to adapt?',topic:'Algorithms',src:'Independent',status:'Experiment',chapter:'#d131',next:'lsoc',
  q:'A solution exists. Can a GRU learn it?',lead:'The first test of a broader question: could AI keep adapting through its own dynamics instead of staying fixed after training?',
  body:`<p><b>Why.</b> Most networks have a fixed architecture, are trained by gradient descent and are then frozen. I am interested in whether a system could keep adapting after that, through its own internal state and local rules. Before proposing anything new, I wanted a clean case showing where the standard recipe stops.</p>
<p><b>The task.</b> Each trial shows a direction on a ring. The correct answer is that direction turned by a hidden angle, sorted into one of 16 bins. The angle changes every 4–8 trials, and after each trial the system is told the right answer. To be correct it has to combine three things: the direction now, the previous direction, and the feedback it got for it.</p>
<p><b>Guarding against shortcuts.</b> Earlier synthetic tasks of mine turned out to have shortcuts that need no learning. So here I proved, for an idealised version, that missing any one of the three clues leaves the best possible guess at exactly 1 in 16. I also hand-built a 36-unit GRU that solves the full task, so the solution can be represented.</p>
<p><b>What training did.</b> I trained standard GRUs on seven rungs, from reading out the direction (T1) up to the full task (T3c): hidden sizes 64 and 256, three shared initialisations, 3,000 updates, learning rate 0.001, all fixed in advance. Every run ended either near perfect or at chance. Rungs that combine all three clues went 0 for 18; their loss never left ln 16.</p>
<p>The conclusion holds for these settings only, and it does not by itself show that a new architecture is needed. The hand-built solution uses weights of up to 80, while trained weights moved by at most 2.9 in 3,000 updates, so that particular solution lies far from where training could reach. A longer budget might differ.</p>`,
  demo:'d131',source:'Stage L science report · 42 test results, none excluded. Code: private repository.'},
 {id:'lsoc',title:'LSOC · Learning with fixed weights',topic:'Algorithms',src:'Independent',status:'In progress',
  q:'What can change when the weights stay fixed?',lead:'A system with shared local update rules and persistent state, whose parameters are frozen once deployed.',
  body:`<p>The long-term question: can a system whose parameters are frozen after training still adapt, accumulate knowledge and form reusable internal structure, purely through its own dynamics? The design uses shared, locally computed update rules over persistent node and edge states. This kind of architecture is not new in itself (fast weights, differentiable plasticity and meta-learned RNNs are close relatives), so any novelty has to show up in measured behaviour.</p>
<p>The current task is the same hidden-angle task as D131, and measures adaptation within each block. Results across blocks are not shown yet: testing cumulative learning needs structure that carries from one block to the next. No formal training of the new system has been run.</p>`,
  demo:'lsoc',source:'Experimental design E0-B · task illustration only. Code: private repository.'},
 {id:'paperlens',title:'PaperLens',topic:'Algorithms',src:'Independent',status:'Exploratory audit',
  q:'Can a citation number change a verdict?',lead:'I changed identifiers outside the passage being judged.',
  body:`<p>I changed identifiers outside the passage being judged. Responses changed in five of 92 comparisons across 12 synthetic documents and two models.</p>
<p>The comparisons overlap, so this is not a general error rate. It shows that a change the judge should ignore can still move the verdict.</p>`,
  demo:'paperlens',source:'Phase 1 exploratory report · synthetic documents.'},
 {id:'triangle',title:'Triangle residuals',topic:'Algorithms',src:'Independent',status:'Stopped by its rule',
  q:'Lower error. Longer runtime.',lead:'My approximation cut local output error by about a fifth, then lost on speed.',
  body:`<p>Against a budget-matched baseline, my approximation cut local output error by 20.9% and 19.3% on two held-out proteins. The complete operation ran slower than dense computation at all three tested lengths on an RTX 3060.</p>
<p>The local metric is measured on the first incoming triangle module. Being slower end to end triggered the stop rule I set before the run.</p>`,
  demo:'triangle',source:'Runtime measurements and validation. Code: private repository.',next:'boltz'},
 {id:'boltz',title:'Sparse triangle operations · Boltz',topic:'Algorithms',src:'Independent',status:'Stopped after pilot',
  q:'Does finer selection improve the predicted structure?',lead:'I compared 21 predictions across three proteins.',
  body:`<p>I compared 21 predictions across three proteins. None of the three sparsity settings reached the planned +0.05 gain in distance correlation on any protein. I stopped before training a selector.</p>
<p>21 is the number of predictions. This note measures structure quality; the previous note measures module error and runtime.</p>`,
  demo:'boltz',source:'Pilot report. Code: private repository.',next:'triangle'},

 /* ---------- Science ---------- */
 {id:'repeat',title:'Repeat consistency in EEG',topic:'Science',src:'Independent',status:'Manuscript',
  q:'Should consistent examples carry more weight?',lead:'Reliability weighting, tested on 9,920 queries per participant.',
  body:`<p>I tested reliability weighting on 9,920 queries per participant against 2,480 images from 248 held-out concepts. Across three participants, no result cleared the prespecified rule against both controls.</p>
<p>This uses a different, larger image set than the 200-image test in the EEG chapter. Its numbers should not be compared with those.</p>`,
  demo:'repeat',source:'Research draft, reviewed by an advisor in October 2026 · not peer reviewed.',chapter:'#eeg'},
 {id:'vcsim',title:'VC-SIM',topic:'Science',src:'Independent',status:'Methods note',
  q:'Can a simulation generate the case we want?',lead:'I checked 49 proposed scenarios before comparing statistical methods.',
  body:`<p>I checked 49 proposed scenarios before comparing statistical methods. One target in the first family was unreachable under the stated constraints.</p>
<p>Only the reachability check is shown. The comparison of interval methods is still ahead.</p>`,
  demo:'vcsim',source:'Reach report v0.1.'},
 {id:'scope',title:'Scope Research',topic:'Science',src:'Independent',status:'In progress',
  q:'Which scan counts as baseline?',lead:'An ADNI pipeline that picks one baseline MRI per participant before modeling.',
  body:`<p>I’m building an ADNI data pipeline that selects one baseline MRI per participant before modeling. Model evaluation is still ahead.</p>
<p>The example uses made-up IDs and dates. No restricted scans or participant identifiers appear here.</p>`,
  demo:'scope',source:'Pipeline in progress · no model results yet.'},

 /* ---------- Agents & evaluation ---------- */
 {id:'bsb',title:'Benchmark System Bio',topic:'Agents',src:'Westlake',status:'PRIME companion',
  q:'Can we review an agent without running it again?',lead:'A harness that scores saved responses from the evidence each system exposes.',
  body:`<p>I built a harness that scores saved responses using the evidence each system exposes. It tracks task completion, tool use, recovery from errors and unsupported claims.</p>
<p>Parsing errors and runtime errors are recorded separately, so a broken log is not scored as a wrong answer.</p>`,
  demo:'bsb',source:'Rubric and synthetic examples. Code: private repository.',chapter:'#prime'},
 {id:'interlock',title:'Agent Interlock',topic:'Agents',src:'Independent',status:'Browser and CLI',
  q:'What will this action actually change?',lead:'A guard that compares the intended task with the next action.',
  body:`<p>I built a guard that compares the intended task with the next action. It passed 47 of 58 unseen checks. After I revised the rules, all 58 passed on replay.</p>
<p>Only the first pass tested unseen cases. The second is a regression test.</p>`,
  demo:'interlock',source:'Developer evaluation matrix. Code: private repository.'},
 {id:'taskbound',title:'TaskBound',topic:'Agents',src:'Independent',status:'Offline prototype',
  q:'Which messages may an assistant change?',lead:'A simulated inbox for studying the scope of one instruction.',
  body:`<p>I built a simulated inbox to study the scope of one instruction. Two reviewers agreed on 11 of 12 initial cases. Live-agent evaluation remains open.</p>
<p>The 11 of 12 is agreement between people labeling the cases, not a model score.</p>`,
  demo:'taskbound',source:'Annotation guide and project status.'},
 {id:'opendoor',title:'OpenDoor Trials',topic:'Agents',src:'Independent',status:'Evidence review prototype',
  q:'Which criteria still need evidence?',lead:'A trial matcher that must quote its evidence or mark the criterion open.',
  body:`<p>In one synthetic case, the tool identified 31 trial criteria. The record supported 16 and left 15 open. All 26 quoted passages matched the source text.</p>
<p>This demo checks traceability. Clinical accuracy has not been evaluated.</p>`,
  demo:'opendoor',source:'Synthetic case study',repo:'OpenDoor-Trials'},
 {id:'neurodesign',title:'NeuroDesign',topic:'Agents',src:'Independent',status:'Benchmark prototype',
  q:'How do you check a plan before connecting a model?',lead:'Fixed tool specifications and a rule-based evaluator.',
  body:`<p>This benchmark uses fixed tool specifications and a rule-based evaluator to check sample plans. It runs without a live language model.</p>
<p>There is no model leaderboard. The point is to have the checker working before any model is attached.</p>`,
  demo:'neurodesign',source:'Offline demo. Code: private repository.'},

 /* ---------- Applications & data ---------- */
 {id:'intraday',title:'Intraday volatility',topic:'Applications',src:'Columbia',status:'Team study · IEOR E4525',
  q:'Which mattered more, the model or the rows we scored?',lead:'Linear models and boosted trees on one-minute data for 17 US equities.',
  body:`<p>We compared linear models and boosted trees on one-minute data for 17 US equities across four time splits. Requiring a full benchmark history changed the 30-minute score more than switching models did.</p>
<p>R² is out of sample, relative to a historical-volatility benchmark.</p>`,
  demo:'intraday',source:'Forecasting Intraday Volatility from Trade and Quote Activity · team project, Fall 2026',repo:'intraday-vol-forecast'},
 {id:'discoverni',title:'Discover NI',topic:'Applications',src:'Ulster',status:'Flutter app',
  q:'Can a trip planner work without a signal?',lead:'An offline planner for 50 Northern Ireland attractions.',
  body:`<p>I built an offline planner for 50 Northern Ireland attractions. It groups stops by region, estimates costs and saves itineraries on the phone.</p>
<p>Routes keep nearby stops together. They are example routes, not shortest paths.</p>`,
  demo:'discoverni',source:'ItineraryPlannerService · bundled JSON and on-device storage',repo:'discover-ni'},
 {id:'tripreviewer',title:'TripReviewer',topic:'Applications',src:'Ulster',status:'Angular 17 · Flask · MongoDB',
  q:'Who gets to edit a review?',lead:'Hotel search, reviews, threaded comments and rating summaries.',
  body:`<p>I built hotel search, reviews, threaded comments and rating summaries. The API checks account roles and ownership before edits. The Angular suite recorded 81 passing tests.</p>
<p>Backend tests use an in-memory database substitute. GitHub Actions runs both suites.</p>`,
  demo:'tripreviewer',source:'Architecture and verification',repo:'trip-reviewer'},
 {id:'seedots',title:'SeeDots',topic:'Applications',src:'Independent',status:'Pre-alpha',
  q:'What did you rewind for?',lead:'Pauses, rewinds and learner marks decide when to ask a question.',
  body:`<p>The prototype uses pauses, rewinds and learner marks to decide when to ask a question. Each answer links back to the lecture.</p>`,
  demo:'seedots',source:'Pre-alpha prototype · illustrative clip only.'},
];
// Thought experiment at the end of the notebook (not a research result).
const COINS={q:'What can two clues tell us together?',sub:'Two fair coins land independently. Do they match?'};
