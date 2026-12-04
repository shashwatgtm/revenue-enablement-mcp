"use strict";
// Seller profiles (4 Dec 2026, uniqueness round 3). The looked up facts only help when they change what THIS seller
// should do. A profile holds what a seller of one kind of product needs to know: who buys it, what moves them, how a
// growth, cost, merger, launch, hiring or listing signal changes the deal, and topic rules that read a fact's own words.
// The profile is chosen from the seller's own description of what they sell (your_solution); nothing here is a fact
// about the prospect. Facts come only from src/lookup.ts.
Object.defineProperty(exports, "__esModule", { value: true });
exports.resells = exports.firstMetric = exports.GENERIC = exports.PROFILES = void 0;
exports.deptOf = deptOf;
exports.profileFromWords = profileFromWords;
exports.profileFor = profileFor;
const P = (p) => p;
exports.PROFILES = [
    P({
        id: 'cdp', noun: 'customer data platform', area: 'subscriber and customer data', outcome: 'one usable profile per customer, so retention, upsell and personalisation run on the same data', metrics: 'churn, ARPU, campaign conversion and time to launch a new offer',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Chief Marketing Officer, Chief Commercial Officer or Chief Digital Officer', cares: 'ARPU and churn targets and the cost of each new launch', win: 'a business case in churn points and ARPU, sized to their subscriber base' },
            { role: 'Champion', heart: 'H', titles: 'Head of CRM, Lifecycle or Customer Value Management', cares: 'launching offers and journeys without waiting on data engineering', win: 'a first use case live inside 60 days that they can present as their win' },
            { role: 'Technical evaluator', heart: 'T', titles: 'Head of Data Engineering or Data Platform', cares: 'not adding another copy of customer data, consent and residency rules', win: 'a reference architecture on their warehouse with consent and residency mapped' },
            { role: 'End users', heart: 'A', titles: 'CRM managers, marketing analysts, product managers', cares: 'building audiences without SQL tickets', win: 'a hands on session building one audience they need this quarter' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Data Protection Officer or Legal', cares: 'consent, lawful basis and cross border transfer', win: 'the consent model and data processing terms sent before they ask' },
        ],
        entry: 'the CRM or customer value team, because they feel the data delay on every campaign and can name a use case with a number on it',
        pilot: 'one retention or upsell use case on one market or brand, with a holdout group, so the lift is measured, not claimed',
        depts: /\b(data|crm|marketing|growth|analytics|lifecycle|customer|product)\b/i,
        growth: 'more subscribers and more offers means more segments to run, and data delays start to cost launches',
        cost: 'the team has to keep campaigns running with fewer people, so self serve audiences and automation matter more than new features',
        mna: 'two customer bases and two stacks have to become one view of the customer, which is the exact job of a customer data platform',
        launch: 'each new product or brand needs its own audiences, journeys and measurement from day one',
        expansion: 'each new market brings new consent rules, residency questions and a fresh customer base to understand',
        hiring: 'hiring in data and CRM shows they are building the capability now; the choice is build in house or buy',
        listed: 'public reporting puts ARPU and churn on every quarterly call, so a credible lift has an audience at the top',
        partner: 'a new partner usually means shared customers and shared data, which raises consent and identity questions',
        questions: [
            ['Where does a customer profile live today, and how many systems hold a different version of it?', 'Identify pain'],
            ['How long does it take from an idea for a retention offer to the first message going out?', 'Metrics'],
            ['Which number would this have to move for the budget holder to sign: churn, ARPU, conversion or launch time?', 'Metrics'],
            ['Who decides between building on your warehouse and buying a platform, and what did they decide last time?', 'Decision process'],
            ['What would your data protection team need to see before customer data moves to a new system?', 'Decision criteria'],
            ['Which campaign or launch this half is at risk because the data is not ready?', 'Implicate pain'],
            ['Who else has tried to fix this, and why did it stall?', 'Competition'],
            ['What does procurement need for a new data processor, and how long does it usually take?', 'Paper process'],
        ],
        risks: [['The data team prefers to build on the warehouse they already have', 'propose a composable setup on their warehouse and price the build option honestly'], ['Consent and residency review stalls the deal', 'send the data processing terms and residency map in week one'], ['The champion owns campaigns but not budget', 'tie the case to the commercial number the economic buyer reports']],
        overlap: /\b(customer data platform|cdp|personali[sz]ation engine|audience platform|marketing cloud)\b/i,
        overlapNote: 'its own pages describe customer data or personalisation capability, so expect a build or partner question before a buy',
        topics: [
            { re: /\b(personali[sz]\w*|openai|generative ai|genai|\bai\b|machine learning)\b/i, so: 'AI personalisation is only as good as the customer profile under it; a single profile is the prerequisite', q: 'Which AI or personalisation use case is live today, and what data does it run on?', mail: 'AI personalisation tends to stall on the data under it, not on the model' },
            { re: /\b(launch\w* in|new market|enter\w*|japan|taiwan|indonesia|malaysia|philippines|australia|mvno|telco as a service|tcaas|platform for telcos)\b/i, so: 'each new market or partner brand means a new customer base and new consent rules, so a reusable data layer pays back per launch', q: 'When you launch the next market or partner brand, how much of the customer data setup do you rebuild?', mail: 'every new market tends to mean rebuilding the customer data setup from scratch' },
            { re: /\b(esim|5g|roaming|prepaid|postpaid|plan|bundle|sim)\b/i, so: 'plan and bundle changes are where churn and upsell are decided, so offer targeting is the first use case', q: 'Which plan or bundle change this year has the biggest churn or upsell risk?', mail: 'plan changes are usually where churn and upsell are decided' },
        ],
    }),
    P({
        id: 'telematics', noun: 'fleet telematics and driver safety software', area: 'fleet operations and driver safety', outcome: 'fewer incidents, lower fuel and idle cost, and on time delivery that can be proved to shippers', metrics: 'incident rate, cost per kilometre, on time delivery, driver retention and insurance premiums',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Chief Operating Officer or Chief Executive Officer', cares: 'cost per load, insurance and shipper service levels', win: 'a case in cost per kilometre and incident cost, using their own lanes' },
            { role: 'Champion', heart: 'H', titles: 'Head of Fleet Operations or Head of Carrier Operations', cares: 'visibility of every truck and driver without phone calls', win: 'a live view of one region or carrier group within 30 days' },
            { role: 'Technical evaluator', heart: 'T', titles: 'CTO or Head of Engineering', cares: 'APIs into their own app and dispatch platform, device and data ownership', win: 'the API and data model, plus how mobile only telematics works where no device can be fitted' },
            { role: 'End users', heart: 'A', titles: 'dispatchers, safety officers, carrier managers and drivers', cares: 'tools that do not slow loading or add paperwork', win: 'a driver app or device flow that takes under a minute a day' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Carrier or owner operator partners', cares: 'cost and privacy of tracking trucks they own', win: 'a carrier offer that pays them back (faster payouts, insurance, fuel)' },
        ],
        entry: 'fleet or carrier operations, because they carry the cost of incidents and delays and can run a regional pilot quickly',
        pilot: 'one lane or region, a baseline month, then 60 days on the product with incident, idle and on time numbers compared',
        depts: /\b(operations|fleet|carrier|logistics|safety|dispatch|supply)\b/i,
        growth: 'more loads and more carriers means more trucks they cannot see, and incidents scale with volume',
        cost: 'margin pressure makes fuel, idle time and insurance the fastest savings to prove',
        mna: 'merged fleets run different devices and processes; one telematics layer is how they compare and consolidate',
        launch: 'a new service line needs proof of delivery and service level data from day one',
        expansion: 'a new country means new regulators, new road conditions and cross border lanes to monitor',
        hiring: 'hiring in operations shows volume growth, and each new dispatcher or carrier manager needs the same visibility',
        listed: 'public reporting makes safety and cost per load visible to investors',
        partner: 'a new shipper or OEM partner usually brings service level and data sharing requirements',
        questions: [
            ['How many of the trucks moving your loads do you own, and how many belong to carriers or owner operators?', 'Identify pain'],
            ['How do you see a truck\'s location and driver behaviour today on a carrier owned truck?', 'Identify pain'],
            ['What did incidents, claims and insurance cost you last year, and who owns that number?', 'Metrics'],
            ['Which shippers ask for proof of delivery or safety data, and what happens when you cannot give it?', 'Implicate pain'],
            ['Who signs off on anything that runs on drivers\' phones or in carriers\' trucks?', 'Decision process'],
            ['What would a pilot need to show in 60 days for you to roll it out across a region?', 'Decision criteria'],
            ['What telematics or tracking do you run now, and what made you look again?', 'Competition'],
            ['How do carriers react to tracking, and what would make it worth it for them?', 'Champion'],
        ],
        risks: [['Carriers refuse devices on trucks they own', 'lead with mobile telematics and a carrier benefit, not a device mandate'], ['The engineering team wants to build tracking into their own app', 'offer an SDK or API so they keep the app and you supply the safety layer'], ['Pilot lacks a baseline', 'agree the baseline month and metrics in writing before day one']],
        overlap: /\b(telematics|gps tracking|fleet tracking|driver scoring|dashcam)\b/i,
        overlapNote: 'its own pages already describe tracking or visibility, so position as the safety and telematics layer under their product, not a replacement',
        topics: [
            { re: /\b(electri\w*|\bevs?\b|battery|charging|zero.emission)\b/i, so: 'electric trucks add range, charging and battery state to what dispatch must watch, and mixed diesel and electric fleets need one view', q: 'As electric trucks join the fleet, how will dispatch plan around range and charging, and what data do you get from them today?', mail: 'electric trucks change what dispatch has to watch: range, charging and battery state, alongside the diesel fleet', weight: 3 },
            { re: /\b(uber of|marketplace|on.demand|digital freight|aggregat\w*|carriers?|owner.operators?|asset.light)\b/i, so: 'a digital freight model runs on trucks it does not own, so telematics has to work on carriers\' trucks and drivers\' phones, not only on fitted devices', q: 'On a carrier owned truck, what can you see today, and what would carriers accept?', mail: 'a freight marketplace runs on trucks it does not own, which is where most telematics breaks', weight: 3 },
            { re: /\b(saudi|ksa|riyadh|jeddah|gcc|cross.border|middle east|emea|egypt|pakistan)\b/i, so: 'cross border and multi country lanes bring different rules, road conditions and driver hours to monitor', q: 'Which lanes cross a border, and what goes wrong most often on them?', mail: 'cross border lanes are where delays and incidents cluster' },
            { re: /\b(safety|accident|incident|driver behaviou?r|fatigue)\b/i, so: 'safety is already on their agenda, so the case is cost of incidents, not visibility', q: 'Which safety number does leadership review every month?', mail: 'safety is already on your agenda, so I will keep this to the cost side' },
        ],
    }),
    P({
        id: 'fraud', noun: 'fraud and account takeover prevention', area: 'fraud, risk and account security', outcome: 'fewer account takeovers and fraud losses without adding friction for good customers', metrics: 'fraud loss rate, account takeover rate, false positives, step up friction and manual review time',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Chief Risk Officer or Chief Financial Officer', cares: 'fraud losses, regulator findings and the cost of operations', win: 'losses and review hours avoided, in dollars, on their own volumes' },
            { role: 'Champion', heart: 'H', titles: 'Head of Fraud and Risk Operations', cares: 'catching takeovers earlier with fewer manual reviews', win: 'a back test on their own past takeover cases' },
            { role: 'Technical evaluator', heart: 'T', titles: 'Head of Trust and Safety Engineering or Security Architecture', cares: 'latency, SDK weight, data privacy and fit with in house models', win: 'latency numbers, SDK size and how signals feed their existing models' },
            { role: 'End users', heart: 'A', titles: 'fraud analysts and investigators', cares: 'clear reasons behind each alert and fewer false positives', win: 'an analyst view of one real case, alert to decision' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Compliance, Privacy and Model Risk', cares: 'regulator expectations, consent for behavioural data, model governance', win: 'the privacy assessment and model documentation up front' },
        ],
        entry: 'fraud and risk operations, because they own the loss number and the review queue and can run a back test without a contract',
        pilot: 'a back test on the last six months of confirmed takeover cases, then a shadow run on live traffic before any customer sees a change',
        depts: /\b(fraud|risk|trust|safety|security|compliance|aml|identity)\b/i,
        growth: 'more accounts and more money moving means more targets, and fraud tends to grow faster than the team reviewing it',
        cost: 'fewer people in operations means manual review queues grow unless detection gets sharper',
        mna: 'combining entities brings new products, new customers and new regulators into the same fraud programme',
        launch: 'every new money movement product opens a new fraud surface on day one',
        expansion: 'new markets bring new fraud patterns and new regulators',
        hiring: 'hiring in fraud, trust and safety shows they are investing in in house detection; behavioural signals feed those models rather than replace them',
        listed: 'as a public company, fraud losses and regulator findings reach the quarterly report',
        partner: 'a new bank or card partner usually brings fraud and control requirements written into the contract',
        questions: [
            ['How do most account takeovers start at your company today: phishing, SIM swap, credential stuffing or social engineering?', 'Identify pain'],
            ['At what point do you catch a takeover now: login, device change, first payment, or after the customer calls?', 'Metrics'],
            ['What did takeovers cost last year in losses, reimbursements and review hours?', 'Metrics'],
            ['How many alerts does the team review a day, and what share are false positives?', 'Implicate pain'],
            ['What would a back test on your own past cases need to show for you to run a live pilot?', 'Decision criteria'],
            ['Who signs off on new behavioural or device data from a privacy and model risk view?', 'Decision process'],
            ['Which signals do your in house models use today, and where are the gaps?', 'Competition'],
            ['What do your bank partners or regulators expect from your account security controls?', 'Paper process'],
        ],
        risks: [['The in house team sees a vendor as a threat to their models', 'position behavioural signals as features for their models, not a rival score'], ['Privacy review of behavioural data stalls', 'bring the data minimisation and consent design in the first technical meeting'], ['A back test is promised but never scheduled', 'agree the case sample and dates in the first meeting']],
        overlap: /\b(fraud detection|behaviou?ral biometrics|device fingerprint\w*|risk engine)\b/i,
        overlapNote: 'its own pages describe fraud or risk capability, so expect a build versus buy discussion with the in house team',
        topics: [
            { re: /\b(bank|charter|national association|n\.a\.|stride|deposit|fdic|occ)\b/i, so: 'owning or merging with a bank brings bank regulators closer to its fraud and account security controls, so takeover prevention becomes an exam topic, not only a loss line', q: 'With a bank coming under the same roof, which account security controls will examiners look at first?', mail: 'bringing a bank under the same roof usually means examiners look harder at account takeover controls', weight: 4 },
            { re: /\b(reorgani[sz]\w*|workforce|restructur\w*|reduction)\b/i, so: 'a smaller operations team means the review queue has to shrink, so the case is fewer manual reviews per takeover caught', q: 'After the reorganisation, how is the fraud review queue staffed, and what has to give?', mail: 'after a reorganisation, the review queue usually has to be handled by fewer people', weight: 3 },
            { re: /\b(instant|real.time|pay later|credit|card|loan|advance|transfer)\b/i, so: 'faster money movement leaves less time to stop a takeover before funds leave', q: 'Which products move money fastest, and how much time do you have to stop a takeover on them?', mail: 'the faster money moves, the less time there is to stop a takeover' },
        ],
    }),
    P({
        id: 'grc', noun: 'GRC and compliance automation platform', area: 'security compliance and audit readiness', outcome: 'audit ready controls with less manual evidence collection, and certifications that hold up to customer and bank due diligence', metrics: 'time to certification, audit findings, hours spent on evidence and questionnaires, deals blocked by security reviews',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'CFO or COO (at Series B, often the CEO)', cares: 'the partnership or deal that the certificate unlocks, and audit cost', win: 'a dated plan to the certificate that the partnership needs, with total cost including auditor fees' },
            { role: 'Champion', heart: 'H', titles: 'Head of Security, CISO or Head of Compliance', cares: 'getting certified on time without hiring a team', win: 'a control by control plan with owners and dates' },
            { role: 'Technical evaluator', heart: 'T', titles: 'Head of Engineering or Platform', cares: 'integrations with cloud, identity and code tools, and agent footprint', win: 'the integration list mapped to their stack' },
            { role: 'End users', heart: 'A', titles: 'engineers and control owners', cares: 'not being chased for screenshots', win: 'automatic evidence for the controls they own' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'the partner bank\'s vendor risk team and the auditor', cares: 'scope, observation period and evidence quality', win: 'a scope and timeline the auditor and the bank have both seen' },
        ],
        entry: 'the security or compliance lead, with the CFO or COO in the room early because the partnership date sets the deadline',
        pilot: 'a readiness assessment against the target frameworks in two weeks, with the gap list and a dated plan to audit',
        depts: /\b(security|compliance|risk|grc|audit|legal|privacy)\b/i,
        growth: 'more customers and partners means more security questionnaires and audits, and manual evidence does not scale',
        cost: 'audits still have to pass with fewer people, so automated evidence is the saving',
        mna: 'an acquired entity has to be brought into scope, controls and policies',
        launch: 'a new product often needs its own scope and controls before enterprise customers will buy',
        expansion: 'new markets bring new frameworks and regulators',
        hiring: 'hiring in security and compliance shows the programme is being built now',
        listed: 'a listed company adds financial controls and disclosure duties on top of security frameworks',
        partner: 'a bank or enterprise partnership usually comes with a vendor due diligence that names the certificates required',
        questions: [
            ['Which certificates does the bank partnership need, by what date, and has the bank said which scope it accepts?', 'Decision criteria'],
            ['Have you picked an auditor and an ISO 27001 certification body, and when is fieldwork booked?', 'Paper process'],
            ['Who owns compliance today, and how many hours a week go into evidence and questionnaires?', 'Metrics'],
            ['SOC 2 Type II needs an observation period: when can it start, and does the bank accept a Type I first?', 'Decision criteria'],
            ['What happens to the partnership if the certificate slips by a quarter?', 'Implicate pain'],
            ['Which cloud, identity and code tools do controls need to read from?', 'Decision criteria'],
            ['Who signs, and is the budget held by security, finance or the partnership owner?', 'Economic buyer'],
            ['Which other vendors are you looking at, and what did you like in each demo?', 'Competition'],
        ],
        risks: [['The competitor promises a faster date than an audit allows', 'put the auditor\'s real timeline (observation window, stage 1 and stage 2) on paper for the buyer'], ['The buyer compares licence price only', 'show total cost to certificate: licence, auditor, internal hours'], ['The bank\'s vendor risk team is never met', 'ask for the bank\'s questionnaire now and map it to controls']],
        overlap: /\b(compliance automation|grc platform|soc 2 automation|trust management)\b/i,
        overlapNote: 'its own pages describe compliance automation, so it is a competitor, not a buyer',
        topics: [
            { re: /\b(weeks instead of months|in weeks|days not months|fast(er)? certification)\b/i, so: 'a speed claim invites the question of what the audit itself allows: a SOC 2 Type II observation window and ISO 27001 stage 1 and stage 2 audits are set by the auditor, not the software', q: 'Which steps does that timeline leave out: the observation window, the auditor\'s fieldwork, the certification body\'s stage 2?', mail: 'audit timelines are set by the auditor, not the software', weight: 3 },
            { re: /\b(\d[\d,]*\+?\s*(customers|companies)|trusted by)\b/i, so: 'a large customer count says nothing about fintechs facing a bank due diligence; references at the buyer\'s stage and sector do', q: 'Can you speak to two customers at our stage who passed a bank partner\'s vendor due diligence with this?', mail: 'what matters is references that passed a bank due diligence, not logo counts' },
            { re: /\b(\d+\+?\s*frameworks?)\b/i, so: 'framework count matters less than depth on the two the bank asks for and the bank\'s own questionnaire', q: 'For SOC 2 and ISO 27001 specifically, which controls are fully automated and which still need manual evidence?', mail: 'depth on the two frameworks the bank asks for beats a long list' },
        ],
    }),
    P({
        id: 'plg', noun: 'product led growth analytics and in app onboarding platform', area: 'product adoption and self serve growth', outcome: 'faster time to value for new users and measured adoption of the features that drive expansion', metrics: 'activation rate, time to first value, feature adoption, trial to paid conversion and net revenue retention',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Chief Product Officer or Chief Revenue Officer', cares: 'expansion revenue and the cost of onboarding each customer', win: 'a case in activation and expansion, using their own customer counts' },
            { role: 'Champion', heart: 'H', titles: 'Head of Product Growth, Product Operations or Customer Onboarding', cares: 'showing which features drive retention and shortening onboarding', win: 'one onboarding flow measured end to end in 30 days' },
            { role: 'Technical evaluator', heart: 'T', titles: 'Head of Engineering or Data', cares: 'SDK performance, data model and not slowing the product', win: 'SDK weight, event model and data export to their warehouse' },
            { role: 'End users', heart: 'A', titles: 'product managers, customer success and solutions consultants', cares: 'changing onboarding without engineering releases', win: 'building one in app guide in front of them' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Security and privacy review', cares: 'what user data the SDK collects', win: 'the data collection list and certifications up front' },
        ],
        entry: 'product growth or onboarding, because they own activation and can ship one measured flow quickly',
        pilot: 'one onboarding or feature adoption flow, measured against the current cohort for 30 days',
        depts: /\b(product|growth|customer success|onboarding|solutions|professional services|enablement)\b/i,
        growth: 'more customers and more seats means onboarding cost and time to value decide margins',
        cost: 'fewer onboarding consultants means in product guidance has to carry more of the load',
        mna: 'an acquired product needs to be adopted by the existing customer base, which is an adoption problem',
        launch: 'a new feature only pays back if customers find and use it, so adoption measurement starts on launch day',
        expansion: 'new markets mean new user types and languages to onboard without more consultants',
        hiring: 'hiring in professional services and onboarding shows implementation load is growing with sales',
        listed: 'public reporting puts net revenue retention in front of investors',
        partner: 'partners who implement the product need the same onboarding playbooks',
        questions: [
            ['How long does a new customer take to reach first value today, and who measures it?', 'Metrics'],
            ['Which features predict that an account expands, and how do you know?', 'Identify pain'],
            ['How much of onboarding is done by people versus in the product?', 'Implicate pain'],
            ['When you ship a new feature, how do you know who used it in the first 30 days?', 'Metrics'],
            ['Who would own an in app guidance tool: product, success or marketing?', 'Champion'],
            ['What does engineering need to see before adding an SDK to the product?', 'Decision criteria'],
            ['What analytics and onboarding tools do you use now, and what is missing?', 'Competition'],
            ['Who signs for tools that touch the product, and is it in this year\'s budget?', 'Economic buyer'],
        ],
        risks: [['Engineering resists another SDK', 'show the SDK weight and offer a warehouse native option'], ['Ownership is split between product and success', 'agree one owner and one metric before the pilot'], ['They already have a product analytics tool', 'position onboarding and adoption as the gap, and integrate with what they have']],
        overlap: /\b(product analytics|in.app guidance|digital adoption|onboarding software)\b/i,
        overlapNote: 'its own pages describe product analytics or adoption tooling, so expect overlap questions',
        topics: [
            { re: /\b(\bai\b|agent\w*|copilot|assistant|generative)\b/i, so: 'AI features are new to every user, so adoption has to be guided and measured or the AI spend shows no return', q: 'For the AI capabilities you have launched, what share of active users have tried them, and do you know?', mail: 'new AI features tend to be adopted far less than planned unless the product guides users to them', weight: 3 },
            { re: /\b(time to value|business user|self.serve|easy|no.code|any user)\b/i, so: 'their own promise is fast time to value for business users, which only holds if onboarding is guided and measured', q: 'You promise fast time to value for business users: how long does it actually take today, by customer segment?', mail: 'your own promise of fast time to value is exactly what onboarding has to deliver', weight: 2 },
            { re: /\b(raises?|series [a-h]|funding|valuation)\b/i, so: 'new funding usually means more seats and more customers to onboard per consultant', q: 'How many more customers does the plan behind the round assume, and how many more onboarding people?', mail: 'a funding round usually means many more customers to onboard per consultant' },
        ],
    }),
    P({
        id: 'ai_platform', noun: 'AI agent platform', area: 'AI delivery for clients', outcome: 'AI agents built once and delivered across many clients, with margin on the platform and the services', metrics: 'AI revenue, delivery margin, time to deploy an agent for a client and reuse across clients',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'CEO, Chief Growth Officer or head of the AI practice', cares: 'AI revenue and margin per engagement', win: 'a partner model with margin, deal registration and co-selling' },
            { role: 'Champion', heart: 'H', titles: 'Head of AI or GenAI practice, or alliances lead', cares: 'packaging AI offers clients will buy, and being seen to lead them', win: 'one packaged agent for a client vertical they already serve' },
            { role: 'Technical evaluator', heart: 'T', titles: 'CTO, chief architect or head of data engineering', cares: 'fit with the data platforms their clients run, model choice, security and multi tenancy', win: 'a reference build on the data platform they partner with most' },
            { role: 'End users', heart: 'A', titles: 'delivery leads, solution architects and consultants', cares: 'shipping client agents without building plumbing each time', win: 'a two week build of one client use case with their team' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'the team that owns their in house AI products or accelerators', cares: 'a vendor platform competing with their own IP', win: 'a clear line: their IP on top, the platform underneath' },
        ],
        entry: 'the AI or GenAI practice lead together with alliances, because reselling needs both a delivery owner and a partner programme owner',
        pilot: 'one agent for one existing client in a vertical where they already have a practice, delivered on the platform with their team',
        depts: /\b(ai|genai|data|machine learning|ml|alliances|partner|solutions|engineering|consult)\b/i,
        growth: 'more clients asking for AI means delivery capacity, not demand, becomes the limit; a platform lets the same team ship more agents',
        cost: 'margin pressure on services makes reusable platforms more attractive than custom builds',
        mna: 'an acquired practice brings a new client vertical where packaged agents can be offered at once',
        launch: 'a new offer needs something clients can see working in weeks',
        expansion: 'new regions need repeatable offers, not custom builds',
        hiring: 'hiring in AI, data and solutions roles shows the practice is scaling; a platform raises output per hire',
        listed: 'as a listed firm, AI revenue is a line investors ask about',
        partner: 'an ecosystem award or alliance shows which data platform their clients run, and where the platform must fit',
        questions: [
            ['Which client requests for AI agents did you turn down or delay this year, and why?', 'Identify pain'],
            ['How do you deliver AI agents for clients today: your own accelerators, hyperscaler tools, or custom builds?', 'Competition'],
            ['Where would a third party agent platform conflict with your own products or accelerators?', 'Decision criteria'],
            ['What margin do you need on a resold platform, and how do you prefer to price AI work to clients?', 'Metrics'],
            ['Who owns partner decisions: alliances, the AI practice, or the CTO?', 'Decision process'],
            ['Which client vertical would you take a packaged agent to first, and which client would pilot it?', 'Champion'],
            ['What do your clients\' security teams ask before an AI agent touches their data?', 'Decision criteria'],
            ['What does onboarding a new technology partner involve on your side, and how long does it take?', 'Paper process'],
        ],
        risks: [['They see the platform as a rival to their own IP', 'agree what stays theirs and position the platform as the layer under it'], ['A hyperscaler or data platform partner offers similar tools for free', 'show time to deploy and multi client reuse against building on raw tools'], ['No named first client', 'make the first client pilot part of the partner agreement']],
        overlap: /\b(\bai\b|agent\w*|accelerator|platform|product|suite)\b/i,
        overlapNote: 'its own product pages show AI or analytics products of its own, so the partner question is what stays its IP and what runs on your platform',
        topics: [
            { re: /\b(acqui\w*)\b/i, so: 'an acquired practice opens a vertical where a packaged agent can be sold to the acquired firm\'s clients at once', q: 'Which use cases do the acquired team\'s clients ask for most, and could a packaged agent serve them this year?', mail: 'an acquisition like that usually brings clients who want something new to show for it', weight: 4 },
            { re: /\b(databricks|snowflake|microsoft|azure|google cloud|aws|salesforce|sap|servicenow)\b/i, so: 'the alliance named shows where their clients\' data sits, so the platform has to run natively on it', q: 'Most of your client work runs on the platform you were recognised for: would agents need to run inside it?', mail: 'the platform you are recognised on is where client agents would have to run', weight: 3 },
            { re: /\b(rebate|accelerator|product|platform|ai|suite|copilot)\b/i, so: 'they already sell their own AI or analytics products, so reselling works only if the platform sits under their IP, not beside it', q: 'How would a resold agent platform sit next to your own products: under them, beside them, or not at all?', mail: 'you already sell your own AI products, so the question is what a platform underneath them would add', weight: 2 },
        ],
    }),
    P({
        id: 'cpq', noun: 'deal desk and CPQ tool for complex enterprise deals', area: 'pricing, quoting and deal approvals', outcome: 'faster, consistent quotes and approvals on complex deals with less margin leakage', metrics: 'quote turnaround time, approval cycle time, discount levels, deal desk hours and forecast accuracy',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Chief Revenue Officer or CFO', cares: 'margin on large deals, forecast accuracy and sales cycle length', win: 'cycle days and discount points saved on their own deal sizes' },
            { role: 'Champion', heart: 'H', titles: 'Head of Sales Operations or Deal Desk', cares: 'getting complex quotes out without spreadsheets and email chains', win: 'one real recent deal rebuilt in the tool in front of them' },
            { role: 'Technical evaluator', heart: 'T', titles: 'CRM and revenue systems owner, finance systems', cares: 'CRM and billing integration, pricing rules, multi currency and entities', win: 'the integration plan with their CRM and contracts flow' },
            { role: 'End users', heart: 'A', titles: 'account executives, solution consultants, deal desk analysts', cares: 'quotes in hours, not weeks', win: 'a quote built in minutes for a deal like theirs' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Finance and legal', cares: 'revenue recognition, approval policy and contract terms', win: 'the approval matrix and audit trail shown early' },
        ],
        entry: 'sales operations or the deal desk, because they own quoting and approvals and feel every slow complex deal',
        pilot: 'rebuild three recent complex deals in the tool and compare turnaround and approvals with what actually happened',
        depts: /\b(sales|revenue|deal desk|commercial|operations|finance|pricing|business development|client)\b/i,
        growth: 'more deals and bigger deals mean more pricing exceptions and longer approval chains',
        cost: 'fewer people in sales operations means quotes and approvals have to move with less manual work',
        mna: 'merged product lines and price books have to be quoted together',
        launch: 'a new product or pricing model has to reach every quote at once',
        expansion: 'new regions bring new currencies, entities, tax and approval rules to every quote',
        hiring: 'hiring sellers or deal desk staff means more quotes and more approvals per quarter',
        listed: 'public reporting puts revenue recognition and forecast accuracy under audit',
        partner: 'resellers and partners bring partner pricing and margin rules into every quote',
        questions: [
            ['Walk me through your last large deal: how many quote versions, how many approvers, how many days?', 'Identify pain'],
            ['Where are pricing rules kept today: CRM, spreadsheets, or in people\'s heads?', 'Identify pain'],
            ['What does a pricing exception cost you in time and margin?', 'Metrics'],
            ['How do you quote multi year, multi entity or multi currency deals now?', 'Implicate pain'],
            ['Who approves discounts above standard, and how long does it take on average?', 'Decision process'],
            ['What would finance need to see to trust quotes coming out of a new tool?', 'Decision criteria'],
            ['Have you tried CPQ before? What happened?', 'Competition'],
            ['Who owns this budget, and when are revenue operations tools reviewed?', 'Economic buyer'],
        ],
        risks: [['A failed CPQ project in their past', 'ask about it on the first call and design the pilot around what went wrong'], ['CRM team wants to build in the CRM', 'show what custom builds cost to maintain on complex pricing'], ['Deals are few but huge', 'price on deal volume and value, not seats']],
        overlap: /\b(cpq|configure.price.quote|deal desk|quoting software)\b/i,
        overlapNote: 'its own pages describe quoting or deal desk tooling, so expect overlap',
        topics: [
            { re: /\b(tier 1|global institutions|banks?|financial institutions|enterprise)\b/i, so: 'selling to tier 1 banks means few, very large deals with long procurement, many approvers and bespoke terms, which is where quoting and approvals slow down', q: 'On a tier 1 bank deal, how many people touch the commercial terms before signature, and how long does it take?', mail: 'deals with tier 1 banks tend to carry many approvers and bespoke terms, which is where quoting slows down', weight: 3 },
            { re: /\b(lisbon|portugal|singapore|new york|london|sydney|tokyo|dubai)\b/i, so: 'hubs in several countries mean quotes cross entities, currencies and approval rules', q: 'When a deal is sold from one region and delivered from another, how is it quoted and approved?', mail: 'running teams across several countries usually means quotes cross entities and currencies', weight: 2 },
            { re: /\b(saas|subscription|cloud|usage|consumption|licen[cs]\w*)\b/i, so: 'subscription or usage pricing makes quotes and renewals harder to keep consistent', q: 'How do you quote subscription and usage components together on one deal?', mail: 'mixing licence, subscription and usage components is where quotes get inconsistent' },
        ],
    }),
    P({
        id: 'ccqa', noun: 'AI contact centre quality assurance product', area: 'contact centre quality and compliance', outcome: 'every conversation scored instead of a small sample, with coaching and compliance issues found early', metrics: 'share of conversations reviewed, quality score, compliance breaches, average handle time, first contact resolution and CSAT',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'Head of Customer Experience, COO or VP Operations', cares: 'cost per contact, CSAT and compliance risk', win: 'QA hours saved and compliance risk reduced, priced per agent' },
            { role: 'Champion', heart: 'H', titles: 'Head of Quality or Contact Centre Operations', cares: 'reviewing every call without adding QA analysts', win: 'a week of their own calls scored, with the misses a sample would have missed' },
            { role: 'Technical evaluator', heart: 'T', titles: 'IT, telephony and CCaaS owner, information security', cares: 'integration with the contact centre platform, data residency, call recording access', win: 'the connector for their platform and the data flow diagram' },
            { role: 'End users', heart: 'A', titles: 'QA analysts, team leads and agents', cares: 'fair scoring and useful coaching', win: 'scorecards they help calibrate' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Compliance, legal and works council or HR', cares: 'call recording rules, agent monitoring and data retention', win: 'the retention, consent and agent monitoring policy mapped' },
        ],
        entry: 'the head of quality or contact centre operations, because they own the QA sample and the compliance misses',
        pilot: 'two weeks of calls scored against their current scorecard, compared with what their manual sample found',
        depts: /\b(customer|support|service|contact|cx|experience|quality|operations|care)\b/i,
        growth: 'more customers means more contacts, and the share a manual QA team can review shrinks',
        cost: 'fewer QA analysts means automated scoring is how coverage is kept',
        mna: 'merged contact centres run different scorecards and tools that need one quality standard',
        launch: 'new products bring new contact reasons and new compliance scripts',
        expansion: 'new markets bring new languages and new recording rules',
        hiring: 'hiring in support and contact centre roles means more agents to coach and assure',
        listed: 'public companies face disclosure of customer complaints and conduct issues',
        partner: 'outsourced contact centre partners need the same quality standard',
        questions: [
            ['What share of conversations does QA review today, and how is the sample chosen?', 'Metrics'],
            ['Which compliance or conduct issues did the sample miss last year?', 'Implicate pain'],
            ['Which contact centre platform and recording system do you run, and who owns access?', 'Decision criteria'],
            ['Who decides on the scorecard, and how will agents be consulted?', 'Decision process'],
            ['What has to be true for this to be signed this quarter: security review, legal, procurement?', 'Paper process'],
            ['What would the pilot results need to show to justify rollout across all agents?', 'Decision criteria'],
            ['What other QA or speech analytics tools are you evaluating, and what did you like?', 'Competition'],
            ['Who signs, and is the budget approved or waiting on this decision?', 'Economic buyer'],
        ],
        risks: [['Late stage deals stall in security review of call data', 'start the security questionnaire and data processing terms now, in parallel with commercial terms'], ['The economic buyer has not seen the pilot results', 'get a 20 minute results readout with the economic buyer before the proposal'], ['Agents or works councils object to monitoring', 'involve team leads in scorecard calibration and share the agent policy early']],
        overlap: /\b(contact cent(er|re) software|quality assurance|speech analytics|conversation intelligence|cx (ai|series|platform))\b/i,
        overlapNote: 'its own pages describe contact centre or CX AI products, so it may be a competitor or a partner, not only a buyer',
        topics: [
            { re: /\b(bank\w*|financial institutions?|fintech|payments?|card|lending|insurance)\b/i, so: 'financial services contact centres carry conduct and complaints rules, so compliance QA on every call is the strongest case', q: 'Which conduct or complaints rules apply to your calls, and how do you prove compliance today?', mail: 'in financial services, scoring every call is usually a compliance case before it is a productivity case', weight: 3 },
            { re: /\b(cx|customer experience|contact cent(er|re)|call cent(er|re)|customer service)\b/i, so: 'they already work on customer experience, so the question is whether they build QA in house or buy it', q: 'Is QA for your own contact centre something you would build, given your own CX work, or buy?', mail: 'given your own work on customer experience, the question is build or buy for QA' },
        ],
    }),
    P({
        id: 'devex', noun: 'internal developer portal and developer experience platform', area: 'engineering productivity and service ownership', outcome: 'engineers find, ship and own services faster, with standards and change controls built in', metrics: 'deployment frequency, lead time for changes, onboarding time for engineers, service ownership coverage and change failure rate',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'CTO or SVP Engineering', cares: 'engineering output per head and reliability', win: 'hours saved per engineer and onboarding time, on their engineering headcount' },
            { role: 'Champion', heart: 'H', titles: 'Head of Platform Engineering or Developer Experience', cares: 'golden paths and a service catalogue engineers actually use', win: 'a working catalogue of their real services in two weeks' },
            { role: 'Technical evaluator', heart: 'T', titles: 'principal engineers, SRE and security engineering', cares: 'build versus Backstage, plugin model, security and SSO', win: 'an honest build versus buy comparison on their stack' },
            { role: 'End users', heart: 'A', titles: 'product engineers and new hires', cares: 'finding owners, docs and templates without asking around', win: 'a new service template that ships to production in a day' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'internal audit and compliance (for a public company, SOX IT controls)', cares: 'change management evidence and access reviews', win: 'scorecards that produce change control evidence automatically' },
        ],
        entry: 'platform engineering or developer experience, because they own golden paths and the service catalogue',
        pilot: 'import their services and owners, ship one golden path template and one scorecard in four weeks',
        depts: /\b(engineering|platform|infrastructure|developer|devops|sre|security|data|software|weave|ai)\b/i,
        growth: 'more engineers and more services means ownership and onboarding break first',
        cost: 'efficiency pressure makes engineering output per head the number to move',
        mna: 'acquired engineering teams bring their own services and tools into one catalogue',
        launch: 'new AI and product launches add services and teams faster than ownership and standards keep up',
        expansion: 'new engineering hubs need the same paved paths and standards from day one',
        hiring: 'engineering hiring means onboarding time per engineer multiplies across every hire',
        listed: 'a recently listed company has to show IT general controls, including change management, to its auditor; scorecards that prove change controls are a compliance case, not only a productivity case',
        partner: 'platform partners and integrations add services to own and secure',
        questions: [
            ['How many services do you run, and what share have a clear owner today?', 'Identify pain'],
            ['How long does it take a new engineer to ship to production?', 'Metrics'],
            ['Have you tried Backstage or a home built portal? What happened?', 'Competition'],
            ['How do you evidence change management and access reviews for your auditor today?', 'Decision criteria'],
            ['Which engineering number does the CTO report to the board?', 'Metrics'],
            ['Who decides on developer tooling: platform team, CTO, or a tools council?', 'Decision process'],
            ['What does security need before a portal can read from your code, cloud and CI systems?', 'Decision criteria'],
            ['When are engineering tools budgeted for next year?', 'Paper process'],
        ],
        risks: [['The platform team prefers to build on Backstage', 'show maintenance cost of a home built portal and offer Backstage compatibility'], ['Engineers do not adopt the portal', 'start with one painful workflow (new service, on call ownership), not a catalogue for its own sake'], ['Budget sits with a CTO focused on AI launches', 'tie the case to shipping AI features faster and safer']],
        overlap: /\b(developer portal|internal developer platform|backstage|service catalog(ue)?)\b/i,
        overlapNote: 'its own pages describe developer platform tooling, so expect build or overlap questions',
        topics: [
            { re: /\b(\bai\b|agent\w*|model|weave|copilot|make|code)\b/i, so: 'shipping AI features adds new services, models and teams, and ownership and standards fall behind first', q: 'How many new services did the AI launches add this year, and who owns each one?', mail: 'AI launches tend to add services faster than ownership and standards keep up', weight: 3 },
            { re: /\b(public company|10-k|10-q|listed|nyse|nasdaq|ipo)\b/i, so: 'as a public company, change management evidence is audited every year, so engineering controls carry a compliance case', q: 'How do you produce change management evidence for your auditor today, and how many engineering hours does it take?', mail: 'as a public company, change controls are audited every year, and that evidence usually comes from engineers\' time', weight: 3 },
        ],
    }),
    P({
        id: 'support_ai', noun: 'customer support AI agent', area: 'customer support and service', outcome: 'more tickets resolved without an agent, faster answers and lower cost per contact', metrics: 'automated resolution rate, cost per ticket, first response time, CSAT and agent handle time',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'COO, Chief Customer Officer or CFO', cares: 'support cost as the customer base grows', win: 'cost per ticket and headcount avoided, on their ticket volumes' },
            { role: 'Champion', heart: 'H', titles: 'Head of Customer Support or Customer Experience', cares: 'resolution rate and CSAT without hiring', win: 'a pilot on their top ticket reasons with resolution measured' },
            { role: 'Technical evaluator', heart: 'T', titles: 'CTO, IT or the helpdesk platform owner', cares: 'integration with the helpdesk and knowledge base, data residency, local language quality', win: 'the connector for their helpdesk and a test in their languages' },
            { role: 'End users', heart: 'A', titles: 'support agents and team leads', cares: 'AI that hands over cleanly and does not create rework', win: 'the handover flow on a real ticket' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'Legal, data protection and security', cares: 'customer data in a third party AI, local data protection law', win: 'the data processing terms and residency options up front' },
        ],
        entry: 'the head of support or customer experience, because they own ticket volume and the cost per contact',
        pilot: 'the top five ticket reasons in one language and channel for 30 days, resolution and CSAT measured against the current queue',
        depts: /\b(support|customer|service|success|experience|care|operations)\b/i,
        growth: 'more customers means ticket volume grows faster than the support team can hire',
        cost: 'cost pressure makes automated resolution the fastest saving to prove',
        mna: 'merged product lines bring new ticket types and knowledge bases to unify',
        launch: 'new products bring new questions that the knowledge base does not yet answer',
        expansion: 'new markets bring new languages and channels to support',
        hiring: 'hiring support agents shows volume outgrowing the team',
        listed: 'public reporting puts support cost and customer satisfaction in view',
        partner: 'partners and resellers bring their own support expectations',
        questions: [
            ['What are your top five ticket reasons, and what share could be answered from your own help content?', 'Identify pain'],
            ['Which channels and languages carry most tickets?', 'Decision criteria'],
            ['What does a ticket cost you today, and how fast is volume growing?', 'Metrics'],
            ['What did you see in the other proposals, and what made you shortlist us?', 'Competition'],
            ['Who signs, and what has to happen before the end of the quarter?', 'Paper process'],
            ['What would make the pilot a clear success for the economic buyer?', 'Decision criteria'],
            ['What does your data protection team need for customer data in an AI tool?', 'Decision criteria'],
            ['Which helpdesk does the team work in, and would you change it?', 'Decision process'],
        ],
        risks: [['The global competitor is already their helpdesk vendor', 'compete on resolution rate in their languages and on total cost, and integrate with the helpdesk rather than replace it'], ['The local vendor wins on price and language', 'show resolution quality in the local language on their own tickets'], ['Proposal stalls at legal on data processing', 'send data processing terms and residency options with the proposal']],
        overlap: /\b(omnichannel|chatbot|customer service software|helpdesk|crm|whatsapp|customer engagement|contact cent(er|re))\b/i,
        overlapNote: 'its own product pages describe customer engagement, chatbot or helpdesk products, so it may build this itself, resell it, or treat you as a competitor; ask which before pricing',
        topics: [
            { re: /\b(qontak|omnichannel|whatsapp|chatbot|crm|customer engagement)\b/i, so: 'they sell customer engagement software themselves, so the deal may be about embedding your agent in their product, not only their own support', q: 'Is this for your own support team, or would the agent also run inside your customer engagement product?', mail: 'since you also sell customer engagement software, the agent may matter for your product as well as your own support', weight: 4 },
            { re: /\b(indonesia\w*|bahasa|jakarta|vietnam|thai|philippin\w*)\b/i, so: 'local language quality decides resolution rates, which is where a local vendor competes', q: 'How well do the tools you are evaluating answer in Bahasa Indonesia on your real tickets?', mail: 'resolution in the local language on real tickets is what decides these evaluations' },
        ],
    }),
    P({
        id: 'billing', noun: 'billing, payments or revenue recognition software', area: 'billing, collections and revenue operations', outcome: 'accurate invoices and revenue recognition at scale with less manual finance work', metrics: 'days sales outstanding, billing errors, close time and revenue leakage',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'CFO', cares: 'close time, audit readiness and revenue leakage', win: 'close days and leakage avoided on their revenue' },
            { role: 'Champion', heart: 'H', titles: 'Controller or Head of Revenue Operations', cares: 'invoicing complex pricing without spreadsheets', win: 'one month of invoices rebuilt and reconciled' },
            { role: 'Technical evaluator', heart: 'T', titles: 'finance systems lead or engineering', cares: 'ERP and CRM integration, usage data pipelines', win: 'the integration design with their ERP' },
            { role: 'End users', heart: 'A', titles: 'billing and accounts receivable teams', cares: 'fewer disputes and manual adjustments', win: 'the dispute workflow on a real case' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'auditors and tax', cares: 'revenue recognition rules and tax compliance', win: 'the audit trail and tax coverage' },
        ],
        entry: 'the controller or revenue operations lead', pilot: 'one month of billing run in parallel and reconciled',
        depts: /\b(finance|accounting|billing|revenue|controller|tax)\b/i,
        growth: 'faster revenue growth with a small finance team is where billing breaks', cost: 'fewer finance staff means automation must carry the close', mna: 'merged entities need one billing and revenue process', launch: 'new pricing models must be billable on launch day', expansion: 'new countries bring new currencies, taxes and invoicing rules', hiring: 'finance hiring shows the close is straining', listed: 'listed companies face audited revenue recognition', partner: 'partners add revenue share and settlement',
        questions: [['How long is your monthly close, and where does billing slow it?', 'Metrics'], ['How many invoices need manual adjustment each month?', 'Identify pain'], ['How do you bill usage or credits today?', 'Identify pain'], ['Who decides on finance systems, and when?', 'Decision process'], ['What would your auditor need to see?', 'Decision criteria'], ['What tools have you tried?', 'Competition']],
        risks: [['ERP integration scope grows', 'agree the integration scope in writing'], ['Finance team too busy to run a pilot', 'run the parallel month for them']],
        overlap: /\b(billing|invoic\w*|payments platform)\b/i, overlapNote: 'its own pages describe billing or payments capability',
        topics: [{ re: /\b(usage|credits?|consumption|pay as you go)\b/i, so: 'usage or credit pricing makes billing and revenue recognition the first thing to break', q: 'How are usage or credits billed and recognised today?', mail: 'usage and credit pricing is usually where billing breaks first', weight: 3 }],
    }),
    P({
        id: 'security', noun: 'security product', area: 'security operations and risk', outcome: 'lower breach risk and less analyst time per incident', metrics: 'mean time to detect and respond, incidents, audit findings and analyst hours',
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: 'CISO or CIO', cares: 'risk reduction the board can understand', win: 'risk and analyst hours reduced, mapped to their frameworks' },
            { role: 'Champion', heart: 'H', titles: 'Head of Security Operations or Security Engineering', cares: 'fewer alerts and faster response', win: 'a proof on their own telemetry' },
            { role: 'Technical evaluator', heart: 'T', titles: 'security architects', cares: 'coverage, integration and performance', win: 'integration with their stack shown live' },
            { role: 'End users', heart: 'A', titles: 'analysts and engineers', cares: 'less noise', win: 'their own alerts triaged in the product' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'procurement and legal', cares: 'vendor risk and data handling', win: 'the vendor security pack up front' },
        ],
        entry: 'security operations', pilot: 'a 30 day proof on their own telemetry with agreed success criteria',
        depts: /\b(security|infosec|soc|risk|compliance|infrastructure)\b/i,
        growth: 'growth expands the attack surface faster than the team', cost: 'a smaller team needs fewer, better alerts', mna: 'acquisitions bring unknown systems into scope', launch: 'new products add new attack surface', expansion: 'new regions bring new regulations', hiring: 'security hiring shows the programme is growing', listed: 'listed companies must disclose material incidents', partner: 'partners bring third party risk',
        questions: [['What incident or audit finding started this project?', 'Identify pain'], ['How many alerts a day, and how many are acted on?', 'Metrics'], ['Which frameworks do you report against?', 'Decision criteria'], ['Who signs security spend?', 'Economic buyer'], ['What else are you evaluating?', 'Competition'], ['What does a proof need to show?', 'Decision criteria']],
        risks: [['Proof without success criteria drifts', 'agree criteria in writing'], ['Budget frozen after an incident elsewhere', 'tie to a named risk the board saw']],
        overlap: /\b(cyber ?security|threat detection|siem|xdr|edr)\b/i, overlapNote: 'its own pages describe security products',
        topics: [{ re: /\b(breach|incident|cyber ?attack|ransomware)\b/i, so: 'a recent incident moves security spend up the agenda', q: 'What changed in your security priorities after the incident?', mail: 'after an incident, priorities and budgets usually move', weight: 3 }],
    }),
];
exports.GENERIC = {
    id: 'generic', noun: 'your product', area: 'the area your product serves', outcome: 'the outcome your product delivers', metrics: 'the number the buyer reports on for this area',
    roles: [
        { role: 'Economic buyer', heart: 'E', titles: 'the executive who owns the budget for this area', cares: 'the reported number this project moves', win: 'a case in that number, sized to the company' },
        { role: 'Champion', heart: 'H', titles: 'the manager who feels the problem daily', cares: 'a visible win', win: 'a first result they can present' },
        { role: 'Technical evaluator', heart: 'T', titles: 'IT, security or the systems owner', cares: 'integration and risk', win: 'the integration and security pack' },
        { role: 'End users', heart: 'A', titles: 'the team that would use it every day', cares: 'less manual work', win: 'a hands on session on their real work' },
        { role: 'Blocker to plan for', heart: 'T', titles: 'procurement, legal or finance', cares: 'terms, risk and budget timing', win: 'the paperwork started early' },
    ],
    entry: 'the team that owns the problem day to day', pilot: 'a time boxed pilot with a baseline and one agreed success metric',
    depts: /./, growth: 'growth puts strain on the teams and processes your product supports', cost: 'cost pressure means every purchase must show payback inside the year', mna: 'combining companies exposes duplicate tools and processes', launch: 'a new product creates new work for the teams behind it', expansion: 'a new market needs capacity before revenue arrives', hiring: 'hiring shows where the company is investing now', listed: 'public reporting puts the numbers this project moves in front of investors', partner: 'a partnership usually adds work before it adds revenue',
    questions: [['What is the problem costing you today, and who owns that number?', 'Metrics'], ['What happens if nothing changes this year?', 'Implicate pain'], ['Who decides, and who else must agree?', 'Decision process'], ['What must a solution prove to win?', 'Decision criteria'], ['What else are you considering, including doing nothing?', 'Competition'], ['How are purchases like this approved and contracted?', 'Paper process']],
    risks: [['No clear economic buyer', 'ask the champion to introduce the budget owner before the proposal'], ['No compelling event', 'tie the project to a dated company event from the facts below'], ['Procurement starts late', 'start vendor onboarding in parallel']],
    overlap: /$^/, overlapNote: '', topics: [],
};
// Round 4: a category is used only on a clear match in the seller's own words (your_solution), never the prospect's industry.
const MATCH = [
    ['ccqa', /\b(contact cent(er|re)|call cent(er|re)|speech analytics|conversation intelligence)\b/i],
    ['support_ai', /\b(customer support|support (ai|agent|automation|chatbot)|help ?desk|customer service (ai|agent|bot|automation))\b/i],
    ['cdp', /\b(customer data platform|\bcdp\b)\b/i],
    ['telematics', /\b(telematics|fleet (management|safety|tracking)|driver safety|vehicle tracking|dash ?cams?)\b/i],
    ['fraud', /\b(fraud|account takeover|behaviou?ral biometrics|device intelligence)\b/i],
    ['grc', /\b(grc|compliance automation|soc ?2|iso ?27001|audit readiness|governance, risk)\b/i],
    ['plg', /\b(product.led growth|\bplg\b|product analytics|in.app (onboarding|guidance|messaging)|digital adoption)\b/i],
    ['ai_platform', /\b(ai agent platform|agent platform|agentic platform|genai platform|llm platform)\b/i],
    ['cpq', /\b(cpq|deal desk|configure.price.quote|quote.to.cash)\b/i],
    ['devex', /\b(developer portal|developer experience|internal developer|platform engineering|devex|backstage|service catalog(ue)?)\b/i],
    ['billing', /\b(billing|revenue recognition|subscription management|invoic(e|ing) (software|automation|platform))\b/i],
    ['security', /\b(siem|xdr|edr|soar|threat (detection|intelligence|hunting)|vulnerability (management|scanning)|zero trust|endpoint (security|protection)|(cyber)?security (operations|platform|monitoring|awareness( training)?))\b/i],
];
const DEPTS = [
    { key: 'sustainability', re: /\b(carbon|emissions?|esg|sustainability|net zero|decarboni[sz]\w*|scope [123])\b/i, area: 'sustainability and emissions reporting', buyer: 'Chief Sustainability Officer or CFO', champion: 'Head of Sustainability or ESG Reporting', users: 'sustainability analysts and finance staff', tech: 'ERP and data owners and IT security', metrics: 'time to produce the emissions report, data coverage across scopes, audit findings and cost of reporting', jobs: /\b(sustainability|esg|climate|environment\w*)\b/i },
    { key: 'sales', re: /\b(sales|revenue teams?|pipeline|crm|prospect\w*|outbound|lead gen\w*|sellers?|sdrs?|bdrs?|books? meetings|meetings booked)\b/i, area: 'sales', buyer: 'Chief Revenue Officer or VP Sales', champion: 'Head of Sales Operations or Revenue Operations', users: 'account executives, SDRs and sales managers', tech: 'CRM owner and IT security', metrics: 'pipeline coverage, win rate, sales cycle length and quota attainment', jobs: /\b(sales|account|revenue|business development|sdr|bdr)\b/i },
    { key: 'marketing', re: /\b(marketing|campaigns?|seo|content|advertis\w*|demand gen\w*|email marketing|social media|brand)\b/i, area: 'marketing', buyer: 'Chief Marketing Officer', champion: 'Head of Demand Generation or Marketing Operations', users: 'campaign, content and marketing operations managers', tech: 'marketing operations and IT security', metrics: 'pipeline sourced, cost per lead, conversion rate and campaign launch time', jobs: /\b(marketing|growth|brand|content|demand)\b/i },
    { key: 'finance', re: /\b(finance|accounting|accounts payable|accounts receivable|expense\w*|spend management|treasury|financial close|fp&a|tax|bookkeeping|e-?invoic\w*|invoic\w*|payroll (software|processing|platform|automation|engine))\b/i, area: 'finance operations', buyer: 'Chief Financial Officer', champion: 'Financial Controller or Head of FP&A', users: 'accountants and finance operations staff', tech: 'ERP owner and IT security', metrics: 'days to close, cost per transaction, error rate and cash visibility', jobs: /\b(finance|accounting|controller|treasury|tax|fp&a)\b/i },
    { key: 'hiring', re: /\b(recruit\w*|hiring|talent acquisition|applicant tracking|\bats\b|candidates?|job offers?|interview\w*|sourcing)\b/i, area: 'hiring', buyer: 'Chief People Officer or VP Talent', champion: 'Head of Talent Acquisition', users: 'recruiters, hiring managers and coordinators', tech: 'HRIS or ATS owner and IT security', metrics: 'time to hire, cost per hire, offer acceptance rate and quality of hire', jobs: /\b(talent|recruit\w*|people)\b/i },
    { key: 'people', re: /\b(hr|human resources|people (ops|operations|team)|employee\w*|workforce|wellbeing|well-being|wellness|benefits?|mental health|engagement|learning|training|payroll questions|hr helpdesk|onboarding new hires)\b/i, area: 'employee experience and HR operations', buyer: 'Chief People Officer or CHRO', champion: 'Head of HR Operations or People Experience', users: 'HR business partners, HR operations staff and managers', tech: 'HRIS owner and IT security', metrics: 'employee engagement, regretted attrition, HR request volume and time to resolve, and benefit take up', jobs: /\b(people|hr|human resources|benefits|total rewards|employee)\b/i },
    { key: 'fincrime', re: /\b(aml|anti.money laundering|money laundering|kyc|kyb|sanctions screening|sanctions|transaction monitoring|financial crime|pep screening|customer due diligence)\b/i, area: 'financial crime compliance', buyer: 'Chief Compliance Officer or Money Laundering Reporting Officer', champion: 'Head of Financial Crime Operations or AML Operations', users: 'AML analysts and investigators', tech: 'core banking or payments data owner, model risk and IT security', metrics: 'alerts per analyst, false positive rate, time to close an alert, suspicious activity reports filed on time and regulator findings', jobs: /\b(compliance|aml|financial crime|risk|kyc)\b/i },
    { key: 'compliance', re: /\b(compliance|regulatory reporting|audit\w*|controls testing|policy management|risk management|governance)\b/i, area: 'risk and compliance', buyer: 'Chief Risk Officer or Chief Compliance Officer', champion: 'Head of Compliance Operations or Internal Audit', users: 'compliance, risk and audit staff', tech: 'IT security and the owners of the systems in scope', metrics: 'audit findings, time to evidence a control, open issues past due and regulator findings', jobs: /\b(compliance|risk|audit|governance)\b/i },
    { key: 'it', re: /\b(it service|itsm|it operations|device management|identity|access management|saas management|it helpdesk|network\w*)\b/i, area: 'IT operations', buyer: 'Chief Information Officer', champion: 'Head of IT Operations or IT Service Management', users: 'IT administrators and service desk staff', tech: 'IT architecture and security', metrics: 'tickets per employee, time to resolve, licence waste and audit findings', jobs: /\b(it|infrastructure|systems|service desk|helpdesk)\b/i },
    { key: 'engineering', re: /\b(developers?|engineering|code|devops|ci\/cd|software testing|test automation|observability|apis?|cloud (cost|infrastructure)|databases?|kubernetes)\b/i, area: 'software engineering', buyer: 'CTO or VP Engineering', champion: 'Head of Platform Engineering or an Engineering Manager', users: 'software engineers and SREs', tech: 'principal engineers and security engineering', metrics: 'deployment frequency, incident rate, lead time for changes and cloud cost', jobs: /\b(engineer\w*|developer|platform|sre|devops|infrastructure)\b/i },
    { key: 'data', re: /\b(data|analytics|business intelligence|\bbi\b|dashboards?|data warehouse|machine learning|\bml\b|reporting)\b/i, area: 'data and analytics', buyer: 'Chief Data Officer or Head of Data', champion: 'Head of Analytics or Data Engineering', users: 'analysts and data engineers', tech: 'data platform owner and security', metrics: 'time to insight, data quality issues, report backlog and warehouse cost', jobs: /\b(data|analytics|analyst|machine learning|bi)\b/i },
    { key: 'operations', re: /\b(supply chain|inventory|warehous\w*|procurement|logistics|shipping|freight|manufactur\w*|maintenance|field service|scheduling|workforce management|operations)\b/i, area: 'operations', buyer: 'COO or VP Operations', champion: 'Head of Operations, Supply Chain or Field Service', users: 'planners, supervisors and field or floor teams', tech: 'ERP or operations systems owner and IT', metrics: 'on time delivery, utilisation, cost per order or job, and downtime', jobs: /\b(operations|supply|logistics|warehouse|field|planning|procurement|manufactur\w*)\b/i },
    { key: 'cx', re: /\b(customer success|customer experience|customer support|customer service|cx|retention|churn)\b/i, area: 'customer experience', buyer: 'Chief Customer Officer or VP Customer Experience', champion: 'Head of Customer Success or Support', users: 'customer success managers and support agents', tech: 'CRM or helpdesk owner and IT', metrics: 'retention, churn, CSAT and cost to serve', jobs: /\b(customer|success|support|experience)\b/i },
    { key: 'legal', re: /\b(legal|contracts?|clm|privacy|e-?signature)\b/i, area: 'legal and contracts', buyer: 'General Counsel', champion: 'Head of Legal Operations', users: 'lawyers, contract managers and paralegals', tech: 'IT security and records management', metrics: 'contract cycle time, outside counsel spend and compliance findings', jobs: /\b(legal|counsel|contracts?|compliance|privacy)\b/i },
    { key: 'clinical', re: /\b(patients?|dental|dentists?|veterinar\w*|practice management|clinical|hospitals?|clinics?|ehr|emr|pharma\w*|healthcare|care teams?)\b/i, area: 'clinical and care operations', buyer: 'Chief Operating Officer or Chief Medical Information Officer', champion: 'Head of Clinical Operations or Nursing Informatics', users: 'clinicians, nurses and care coordinators', tech: 'health IT, privacy and information security', metrics: 'patient throughput, clinician time per patient, readmissions and compliance findings', jobs: /\b(clinical|nurs\w*|care|medical|health)\b/i },
    { key: 'ecommerce', re: /\b(e-?commerce|storefronts?|checkout|merchandis\w*|retail|point of sale|\bpos\b|marketplaces?)\b/i, area: 'ecommerce and retail', buyer: 'Chief Digital Officer or Head of Ecommerce', champion: 'Ecommerce or Merchandising Manager', users: 'ecommerce, merchandising and store teams', tech: 'ecommerce platform owner and IT', metrics: 'conversion rate, average order value, return rate and stock outs', jobs: /\b(ecommerce|e-commerce|merchandis\w*|retail|store|digital)\b/i },
];
const firstMetric = (m) => { let depth = 0, cut = m.length; for (let i = 0; i < m.length; i++) {
    const ch = m[i];
    if (ch === '(')
        depth++;
    else if (ch === ')')
        depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
        cut = i;
        break;
    }
} return m.slice(0, cut).replace(/\s*\([^)]*\)?\s*$/, '').trim(); };
exports.firstMetric = firstMetric;
const GENERIC_WORDS = /^(software|platform|tool|tools|solution|solutions|system|systems|service|services|product|products|app|apps|application|suite|ai|automation|automated|management|based|powered|cloud|saas|online|digital|smart|teams?|companies|businesses|enterprises?|their|which|helps?|that|with|from|your|our)$/i;
function deptOf(solution) {
    const raw = String(solution || '');
    const WEAK = /^(crm|data|operations|reporting|dashboards?|analytics|content|brand|training|learning|employees?|identity|networks?|apis?|code|retention|compliance|audit\w*|governance|engagement|benefits?|candidates?|workforce)$/i;
    const score = (x) => [...raw.matchAll(new RegExp(x.re.source, 'gi'))].reduce((n, m) => n + (WEAK.test(m[0]) ? 0.5 : 1), 0);
    return DEPTS.map(x => ({ x, n: score(x) })).filter(y => y.n > 0).sort((a, b) => b.n - a.n)[0]?.x.key;
}
function profileFromWords(solution) {
    const raw = String(solution || '').replace(/\s+/g, ' ').trim();
    const lead = raw.replace(/^(we (sell|offer|build|make|provide)|i sell|selling|a|an|the|our)\s+/i, '').replace(/^(a|an|the|our)\s+/i, '');
    const nounM = /^(.{3,80}?)(?:\s+(?:for|that|which|to help|to|so|built for|used by|helping)\s|[,;:(.]|$)/i.exec(lead);
    const noun = (nounM ? nounM[1] : lead.slice(0, 60)).trim() || 'what you sell';
    // keep the seller's own article: "an AI scheduling tool" stays countable inside sentences
    const nA = /^(we (sell|offer|build|make|provide) |i sell |selling )?(a|an)\s/i.test(raw) ? `${/^[aeiou]/i.test(noun) ? 'an' : 'a'} ${noun}` : noun;
    const forM = /\b(?:for|used by|built for)\s+([^,;:.()]{3,70})/i.exec(raw);
    const forWho = forM ? forM[1].trim().replace(/\s+(that|which|to)\s.*$/i, '') : '';
    const doM = /\b(?:that|which|to help|helps?|so that|to)\s+([^;:.()]{6,110})/i.exec(raw);
    const does = doM ? doM[1].trim() : '';
    // the function named in the seller's words; broad words (crm, data, operations) count half, so recruiting CRM reads as hiring
    const WEAK = /^(crm|data|operations|reporting|dashboards?|analytics|content|brand|training|learning|employees?|identity|networks?|apis?|code|retention|compliance|audit\w*|governance|engagement|benefits?|candidates?|workforce)$/i;
    const score = (x) => [...raw.matchAll(new RegExp(x.re.source, 'gi'))].reduce((n, m) => n + (WEAK.test(m[0]) ? 0.5 : 1), 0);
    const d = DEPTS.map(x => ({ x, n: score(x) })).filter(y => y.n > 0).sort((a, b) => b.n - a.n)[0]?.x;
    const team = /\b(teams?|staff|agents|reps|managers|engineers|departments?|desks?|clinicians|nurses|recruiters|marketers|sellers|drivers|technicians|crews|operators|analysts|accountants|lawyers|developers|planners|buyers)\b/i.test(forWho);
    const area = forWho && team ? `the work of ${forWho}` : d ? d.area : `the work ${nA} supports`;
    const metrics = d ? d.metrics : `the time, cost, error rate or revenue that ${nA} is meant to move`;
    const m0 = d ? (0, exports.firstMetric)(metrics) : `the number ${nA} is meant to move`;
    const keys = [...new Set(noun.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length >= 5 && !GENERIC_WORDS.test(w)))].slice(0, 4);
    const overlap = keys.length ? new RegExp('\\b(' + keys.map(k => k.replace(/[^a-z0-9]/g, '')).join('|') + ')\\b', 'i') : /$^/;
    return {
        id: 'words', noun, nounA: nA, area, outcome: does ? does.replace(/^(help|helps)\s+/i, '') : `measurable gains in ${m0} for ${forWho || (d ? d.area : 'the team that uses it')}`, metrics,
        roles: [
            { role: 'Economic buyer', heart: 'E', titles: d ? d.buyer : `the executive who owns the budget for ${team && forWho ? forWho : noun}`, cares: `${m0} and the cost of the team behind it`, win: `a case in ${m0}, sized to the company's own numbers` },
            { role: 'Champion', heart: 'H', titles: d ? d.champion : `the manager who runs ${forWho || 'this work'} day to day`, cares: `a visible win with ${nA} they can present`, win: 'a first result on their own work inside one quarter' },
            { role: 'Technical evaluator', heart: 'T', titles: d ? d.tech : 'IT, security or the owner of the systems it connects to', cares: 'integration, data handling and security review', win: 'the integration map and the security pack sent before they ask' },
            { role: 'End users', heart: 'A', titles: d ? d.users : forWho || 'the team that would use it every day', cares: 'less manual work and no extra steps', win: 'a hands on session on one task they do every week' },
            { role: 'Blocker to plan for', heart: 'T', titles: 'procurement, legal or finance', cares: 'terms, risk and budget timing', win: 'vendor onboarding started in parallel with the pilot' },
        ],
        entry: d ? `${d.champion}, because they own ${d.area} day to day and can name a number ${nA} would move` : `the manager who owns ${forWho || 'the work ' + noun + ' supports'}, because they feel the problem daily`,
        pilot: `a time boxed pilot of ${nA} with one team, a baseline for ${m0} taken first and a decision date agreed in writing`,
        depts: d ? d.jobs : /$^/,
        growth: `growth adds load to ${area}, so ${nA} is easiest to fund while the team is scaling`,
        cost: `cost pressure means ${nA} has to show payback in ${m0} inside the budget year`,
        mna: `combining companies doubles the tools and processes in ${area}, and someone has to choose one`,
        launch: `a new launch adds work to ${area} before it adds revenue`,
        expansion: `a new market needs ${area} to work there from day one`,
        hiring: `new hires in ${area} inherit today's process, so fixing it before they start is cheaper`,
        listed: `public reporting puts ${m0} and its cost in front of investors`,
        partner: `a partnership adds work to ${area} before it adds revenue`,
        questions: [
            [`How is ${area} handled today, and where does it break most often?`, 'Identify pain'],
            [`Which number for ${area} does leadership watch: ${metrics}?`, 'Metrics'],
            [`What happens to this year's targets if ${area} stays as it is?`, 'Implicate pain'],
            [`What would ${nA} have to prove in a pilot for you to buy it?`, 'Decision criteria'],
            [`Who owns the budget for tools like ${nA}, and who else must agree?`, 'Decision process'],
            [`What are you using or considering instead, including building it yourselves?`, 'Competition'],
            [`How are tools like this approved: security review, legal, procurement, and how long does each take?`, 'Paper process'],
            [`Who on the team would gain most if this worked, and would they present it internally?`, 'Champion'],
        ],
        risks: [[`No baseline for ${m0}`, 'take the baseline in the first two weeks, before the pilot starts'], ['No clear economic buyer', 'ask the champion to introduce the budget owner before any proposal'], ['Procurement starts after the verbal yes', 'start vendor onboarding and the security review in parallel']],
        overlap, overlapNote: `their own site describes something close to ${nA}, so ask early whether they would build it, resell it or buy it`, topics: [],
    };
}
// round 5: the category's own business functions. A category profile is used only when the seller's words name one of
// these functions, or name none at all; otherwise the plan is written from the seller's words (AML is not fraud,
// an HR helpdesk is not customer support, a wellbeing benefit is not recruiting).
const SERVES = {
    ccqa: ['cx'], support_ai: ['cx'], cdp: ['data', 'marketing', 'cx'], telematics: ['operations'], fraud: ['it', 'engineering', 'data'],
    grc: ['compliance', 'it', 'legal'], plg: ['data', 'marketing', 'engineering'], ai_platform: ['it', 'data', 'engineering', 'cx', 'sales', 'operations'],
    cpq: ['sales', 'finance'], devex: ['engineering', 'it'], billing: ['finance'], security: ['it', 'engineering', 'people', 'compliance'],
};
function profileFor(solution) {
    const s = String(solution || '');
    const dept = deptOf(s);
    for (const [id, re] of MATCH) {
        if (!re.test(s))
            continue;
        if (dept && !(SERVES[id] || []).includes(dept))
            return profileFromWords(s);
        return exports.PROFILES.find(p => p.id === id) || profileFromWords(s);
    }
    return profileFromWords(s);
}
const resells = (solution) => /\b(resell\w*|reseller|channel|partners? (sell|resell)|white.?label|oem)\b/i.test(String(solution || ''));
exports.resells = resells;
//# sourceMappingURL=profiles.js.map