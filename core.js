/* Workout logic and data. No DOM access, so it runs in both the app and node tests. */
(function (root) {
'use strict';
// type: bar(barbell, 20kg bar) db(per hand) cable stack(pin machine) plate(plate machine) body time round
// k = estimated 1RM per kg of skeletal muscle for an intermediate lifter. Rough starting values, corrected by real sets.
// grp = movement group used to carry real results over to exercises with no record yet.
const X = (name, type, grp, k, m, s, how, err, o = {}) => ({ name, type, grp, k, m, s, how, err, ...o });
const EX = {
squat: X('바벨 백스쿼트','bar','leg',2.9,['대퇴사두','둔근'],['햄스트링','허리'],['바를 승모 위에 얹고 발은 어깨너비, 발끝은 살짝 바깥으로 둡니다.','숨을 들이마셔 배를 단단히 한 뒤 엉덩이와 무릎을 함께 굽혀 앉습니다.','허벅지가 바닥과 나란해질 때까지 내려간 뒤 발바닥 전체로 밀고 일어섭니다.'],'무릎이 안으로 모이거나 뒤꿈치가 뜨면 무게를 낮추세요.',{inc:5,need:'rack',risk:['back','knee'],alt:['legpress','goblet','bulgarian']}),
goblet: X('고블릿 스쿼트','db','leg',.8,['대퇴사두','둔근'],['복근'],['덤벨 하나를 세로로 가슴 앞에 붙여 듭니다.','팔꿈치가 무릎 안쪽을 향하도록 상체를 세우고 앉습니다.','발바닥 전체로 밀며 일어섭니다.'],'덤벨이 가슴에서 떨어지면 허리에 부담이 갑니다.',{one:1,risk:['knee'],alt:['legpress','lunge','hipthrust']}),
legpress: X('레그프레스','plate','leg',5,['대퇴사두','둔근'],['햄스트링'],['등과 엉덩이를 패드에 붙이고 발은 어깨너비로 놓습니다.','무릎이 90도 정도 될 때까지 천천히 내립니다.','발바닥 전체로 밀되 무릎을 끝까지 잠그지 않습니다.'],'엉덩이가 말려 뜨면 너무 깊은 것입니다.',{inc:10,need:'legpress',risk:['knee'],alt:['goblet','bulgarian','hipthrust']}),
bulgarian: X('불가리안 스플릿 스쿼트','db','leg',.45,['대퇴사두','둔근'],['햄스트링'],['뒷발등을 벤치에 올리고 앞발은 두 걸음 앞에 둡니다.','상체를 살짝 숙인 채 앞다리로 버티며 내려갑니다.','앞발 뒤꿈치로 밀어 올라옵니다. 한쪽을 마치고 반대쪽을 합니다.'],'앞발이 벤치에 너무 가까우면 무릎에 부담이 갑니다.',{uni:1,risk:['knee'],alt:['lunge','legpress','hipthrust']}),
lunge: X('덤벨 워킹 런지','db','leg',.42,['대퇴사두','둔근'],['햄스트링'],['양손에 덤벨을 들고 한 발을 크게 내딛습니다.','뒷무릎이 바닥에 닿기 직전까지 내려갑니다.','앞발로 밀며 다음 걸음으로 이어 갑니다.'],'보폭이 좁으면 앞무릎이 많이 밀려 나갑니다.',{uni:1,risk:['knee'],alt:['bulgarian','goblet','legcurl']}),
legext: X('레그 익스텐션','stack','leg',2,['대퇴사두'],[],['무릎이 기계 축과 맞도록 등받이를 조절합니다.','1초에 펴고 위에서 잠깐 멈춥니다.','2~3초에 걸쳐 천천히 내립니다.'],'반동으로 차올리면 무릎에 부담이 갑니다.',{need:'legmachine',risk:['knee'],alt:['legpress','goblet','hipthrust']}),
legcurl: X('시티드 레그컬','stack','hinge',1.5,['햄스트링'],[],['허벅지 패드를 단단히 고정하고 앉습니다.','뒤꿈치를 엉덩이 쪽으로 끝까지 당깁니다.','2~3초에 걸쳐 천천히 폅니다.'],'엉덩이가 뜨면 무게가 무거운 것입니다.',{need:'legmachine',alt:['rdl','hipthrust']}),
hipthrust: X('힙 쓰러스트','bar','hinge',3.2,['둔근'],['햄스트링'],['날개뼈 아래를 벤치에 걸치고 바를 골반에 올립니다.','턱을 당긴 채 엉덩이를 밀어 몸통과 허벅지를 일직선으로 만듭니다.','위에서 1초 멈추고 내립니다.'],'허리를 꺾어 올리지 말고 엉덩이를 조여 올리세요.',{inc:5,need:'rack',alt:['legcurl','backext']}),
rdl: X('루마니안 데드리프트','bar','hinge',2.6,['햄스트링','둔근'],['허리'],['무릎을 살짝 굽힌 채 고정하고 바를 허벅지에 붙입니다.','엉덩이를 뒤로 빼며 정강이 중간까지 바를 내립니다.','허벅지 뒤가 당기면 엉덩이를 앞으로 밀어 일어섭니다.'],'등이 둥글게 말리기 전까지만 내려가세요.',{inc:5,need:'rack',risk:['back'],alt:['legcurl','hipthrust']}),
deadlift: X('컨벤셔널 데드리프트','bar','hinge',3.4,['햄스트링','둔근','허리'],['등','승모'],['바를 발등 가운데 위에 두고 정강이를 가볍게 붙입니다.','가슴을 펴고 배에 힘을 준 뒤 바닥을 밀어내듯 듭니다.','바를 몸에 붙인 채 엉덩이와 무릎을 함께 폅니다.'],'허리가 말리면 바로 멈추고 무게를 낮추세요.',{inc:5,need:'rack',risk:['back'],alt:['trapbar','rdl','hipthrust','legcurl']}),
trapbar: X('트랩바 데드리프트','bar','hinge',3.6,['대퇴사두','둔근'],['햄스트링','등','승모'],['바 가운데에 서서 양쪽 손잡이를 잡습니다.','가슴을 펴고 바닥을 밀어내며 일어섭니다.','같은 길로 천천히 내립니다.'],'팔로 당기지 말고 다리로 미세요.',{inc:5,need:'trapbar',risk:['back'],alt:['deadlift','rdl','legpress','hipthrust']}),
calf: X('스탠딩 카프 레이즈','stack','leg',2.4,['종아리'],[],['발 앞쪽만 발판에 올립니다.','뒤꿈치를 깊게 내려 늘립니다.','끝까지 올려 1초 멈춥니다.'],'튕기듯 하면 종아리에 자극이 줄어듭니다.',{need:'legmachine',alt:['legcurl']}),
bench: X('바벨 벤치프레스','bar','push',2.2,['가슴'],['삼두','어깨 앞'],['날개뼈를 모아 벤치에 붙이고 어깨너비 1.5배 이내로 잡습니다.','팔꿈치를 몸통에서 45~60도로 두고 가슴 아래쪽에 내립니다.','발로 바닥을 밀며 위로 올립니다.'],'혼자 할 때는 안전바를 꼭 걸고, 실패 직전까지 가지 마세요.',{need:'rack',risk:['shoulder'],alt:['dbbench','chestpress','incdb']}),
dbbench: X('덤벨 벤치프레스','db','push',.85,['가슴'],['삼두','어깨 앞'],['덤벨을 허벅지에 올렸다가 뒤로 누우며 가슴 옆에 둡니다.','팔꿈치를 45~60도로 두고 가슴 옆까지 내립니다.','두 덤벨을 가운데로 모으듯 밀어 올립니다.'],'어깨가 앞으로 말리면 날개뼈를 다시 모으세요.',{risk:['shoulder'],alt:['chestpress','bench','incdb']}),
incdb: X('인클라인 덤벨 프레스','db','push',.78,['가슴','어깨 앞'],['삼두'],['벤치를 30도로 세우고 날개뼈를 모읍니다.','덤벨을 윗가슴 옆까지 천천히 내립니다.','윗가슴을 모으며 밀어 올립니다.'],'각도가 45도를 넘으면 어깨 운동에 가까워집니다.',{risk:['shoulder'],alt:['chestpress','dbbench']}),
chestpress: X('머신 체스트 프레스','stack','push',2,['가슴'],['삼두','어깨 앞'],['손잡이가 가슴 중간 높이에 오도록 의자를 맞춥니다.','날개뼈를 등받이에 붙이고 밉니다.','팔꿈치가 몸 뒤로 많이 넘어가기 전까지 돌아옵니다.'],'어깨가 귀 쪽으로 올라가지 않게 하세요.',{need:'chestpress',alt:['dbbench','pushup']}),
pushup: X('푸시업','body','push',0,['가슴'],['삼두','복근'],['손은 어깨보다 조금 넓게, 몸은 머리부터 발끝까지 일직선으로 둡니다.','가슴이 바닥에 닿기 직전까지 내려갑니다.','몸통을 흔들지 않고 밀어 올립니다.'],'허리가 처지면 무릎을 대고 하세요.',{alt:['chestpress']}),
ohp: X('오버헤드 프레스','bar','press',1.4,['어깨 앞','어깨 옆'],['삼두'],['바를 쇄골 위에 두고 배와 엉덩이에 힘을 줍니다.','고개를 살짝 뒤로 빼고 머리 앞으로 곧게 올립니다.','바가 이마를 지나면 머리를 제자리로 넣습니다.'],'목 뒤로 내리지 말고 허리를 꺾지 마세요.',{need:'rack',risk:['shoulder','back'],alt:['dbsp','lateral']}),
dbsp: X('시티드 덤벨 숄더프레스','db','press',.62,['어깨 앞','어깨 옆'],['삼두'],['등받이를 75~85도로 세우고 덤벨을 귀 옆에 둡니다.','팔꿈치를 몸보다 약간 앞에 두고 밀어 올립니다.','귀 높이까지 천천히 내립니다.'],'허리가 등받이에서 많이 뜨면 무겁다는 뜻입니다.',{risk:['shoulder'],alt:['lateral','ohp']}),
lateral: X('사이드 레터럴 레이즈','db','press',.36,['어깨 옆'],[],['덤벨을 몸 옆에 들고 팔꿈치를 살짝 굽힙니다.','몸보다 약간 앞쪽으로, 어깨 높이까지만 올립니다.','2초에 걸쳐 천천히 내립니다.'],'몸을 흔들어 올리면 무게를 낮추세요.',{alt:['cablelat']}),
cablelat: X('케이블 레터럴 레이즈','cable','press',.24,['어깨 옆'],[],['케이블을 맨 아래에 두고 몸 뒤쪽 손으로 잡습니다.','팔꿈치를 살짝 굽힌 채 어깨 높이까지 올립니다.','천천히 내리고 한쪽씩 합니다.'],'손목이 팔꿈치보다 높아지지 않게 하세요.',{uni:1,need:'cable',alt:['lateral']}),
facepull: X('페이스 풀','cable','pull',.8,['어깨 뒤'],['승모'],['로프를 눈높이에 걸고 양손으로 잡습니다.','팔꿈치를 벌리며 얼굴 쪽으로 당깁니다.','손이 귀 옆에 오면 1초 멈춥니다.'],'허리를 뒤로 젖혀 당기지 마세요.',{need:'cable',alt:['reardelt','dbreardelt']}),
reardelt: X('리버스 펙덱','stack','pull',.95,['어깨 뒤'],['승모'],['패드에 가슴을 붙이고 손잡이를 어깨 높이에 맞춥니다.','팔꿈치를 살짝 굽힌 채 뒤로 벌립니다.','천천히 돌아옵니다.'],'날개뼈만 모으지 말고 팔을 벌리는 데 집중하세요.',{need:'pecdeck',alt:['facepull','dbreardelt']}),
dbreardelt: X('벤트오버 리어 레이즈','db','pull',.3,['어깨 뒤'],['승모'],['엉덩이를 뒤로 빼고 상체를 깊이 숙입니다.','팔꿈치를 살짝 굽혀 옆으로 벌려 올립니다.','천천히 내립니다.'],'허리가 불편하면 벤치에 가슴을 대고 하세요.',{risk:['back'],alt:['facepull','reardelt']}),
row: X('바벨 로우','bar','pull',1.9,['등'],['이두','어깨 뒤','허리'],['엉덩이를 뒤로 빼고 상체를 45도 정도 숙입니다.','바를 배꼽 쪽으로 당기며 날개뼈를 모읍니다.','상체 각도를 지키며 천천히 내립니다.'],'상체를 세우며 반동으로 당기지 마세요.',{need:'rack',risk:['back'],alt:['csrow','cablerow','dbrow']}),
csrow: X('체스트 서포티드 로우','plate','pull',1.6,['등'],['이두','어깨 뒤'],['가슴을 패드에 붙이고 손잡이를 잡습니다.','팔꿈치를 뒤로 보내며 당깁니다.','1초 멈췄다가 끝까지 늘립니다.'],'가슴이 패드에서 떨어지면 무거운 것입니다.',{need:'csrow',alt:['cablerow','dbrow']}),
cablerow: X('시티드 케이블 로우','cable','pull',1.8,['등'],['이두','어깨 뒤'],['무릎을 살짝 굽히고 가슴을 폅니다.','손잡이를 배꼽 쪽으로 당깁니다.','어깨가 앞으로 나가도록 천천히 늘립니다.'],'허리를 앞뒤로 흔들지 마세요.',{need:'cable',alt:['csrow','dbrow']}),
dbrow: X('원암 덤벨 로우','db','pull',.95,['등'],['이두'],['한 손과 무릎을 벤치에 대고 등을 평평하게 둡니다.','덤벨을 골반 쪽으로 당깁니다.','어깨가 늘어날 때까지 내립니다. 한쪽씩 합니다.'],'몸통을 돌려 들어 올리지 마세요.',{uni:1,alt:['cablerow','csrow']}),
latpull: X('랫풀다운','cable','pull',1.85,['등'],['이두','어깨 뒤'],['어깨너비보다 조금 넓게 잡고 허벅지를 고정합니다.','가슴을 들고 팔꿈치를 옆구리로 내리듯 당깁니다.','바가 윗가슴에 오면 천천히 올립니다.'],'목 뒤로 당기지 마세요.',{need:'cable',alt:['pullup','cablerow','dbrow']}),
pullup: X('풀업','body','pull',0,['등'],['이두','복근'],['어깨너비보다 조금 넓게 매달립니다.','가슴을 바 쪽으로 보낸다는 느낌으로 당깁니다.','팔이 펴질 때까지 천천히 내려옵니다.'],'횟수가 모자라면 밴드나 보조 머신을 쓰세요.',{need:'pullbar',alt:['latpull','cablerow']}),
shrug: X('덤벨 쉬러그','db','pull',1.05,['승모'],[],['덤벨을 몸 옆에 들고 바로 섭니다.','어깨를 귀 쪽으로 곧게 올립니다.','위에서 1초 멈추고 천천히 내립니다.'],'어깨를 돌리지 마세요.',{risk:['neck'],alt:['bbshrug','facepull']}),
bbshrug: X('바벨 쉬러그','bar','pull',2.7,['승모'],[],['바를 허벅지 앞에 어깨너비로 잡습니다.','팔을 편 채 어깨만 위로 올립니다.','1초 멈추고 천천히 내립니다.'],'팔꿈치를 굽혀 당기지 마세요.',{inc:5,need:'rack',risk:['neck'],alt:['shrug','facepull']}),
curl: X('바벨 컬','bar','arm',1.05,['이두'],[],['팔꿈치를 옆구리에 붙입니다.','반동 없이 가슴 앞까지 올립니다.','2~3초에 걸쳐 내립니다.'],'허리를 젖히면 무게를 낮추세요.',{light:1,alt:['inccurl']}),
inccurl: X('인클라인 덤벨 컬','db','arm',.4,['이두'],[],['벤치를 50~60도로 눕히고 팔을 아래로 늘어뜨립니다.','팔꿈치 위치를 고정하고 올립니다.','끝까지 천천히 늘립니다.'],'팔꿈치가 앞으로 나오지 않게 하세요.',{alt:['curl']}),
pushdown: X('케이블 푸시다운','cable','arm',.95,['삼두'],[],['팔꿈치를 옆구리에 붙입니다.','팔을 끝까지 펴서 1초 멈춥니다.','가슴 높이까지 천천히 돌아옵니다.'],'어깨로 누르지 말고 팔꿈치만 펴세요.',{need:'cable',alt:['ohtri','pushup']}),
ohtri: X('오버헤드 케이블 익스텐션','cable','arm',.8,['삼두'],[],['케이블을 등지고 로프를 머리 뒤에 둡니다.','팔꿈치를 앞으로 향하게 고정하고 폅니다.','삼두가 늘어날 때까지 천천히 돌아옵니다.'],'팔꿈치가 옆으로 벌어지지 않게 하세요.',{need:'cable',risk:['shoulder'],alt:['pushdown']}),
extrot: X('케이블 외회전','cable','arm',.2,['회전근개'],[],['팔꿈치를 90도로 굽혀 옆구리에 붙입니다.','손을 바깥쪽으로 천천히 돌립니다.','천천히 돌아옵니다. 한쪽씩 합니다.'],'무게보다 느린 움직임이 중요합니다.',{uni:1,need:'cable',alt:['facepull']}),
plank: X('플랭크','time','core',0,['복근'],[],['팔꿈치를 어깨 아래에 두고 엎드립니다.','배와 엉덩이를 조여 몸을 일직선으로 만듭니다.','숨을 참지 않고 버팁니다.'],'허리가 처지면 그 세트는 끝입니다.',{alt:['pallof','hangknee']}),
pallof: X('팔로프 프레스','cable','core',.42,['복근'],[],['케이블을 가슴 높이에 두고 옆으로 섭니다.','손잡이를 가슴 앞으로 쭉 밀어 2초 버팁니다.','몸이 돌아가지 않게 돌아옵니다. 양쪽 모두 합니다.'],'골반이 돌아가면 무게를 낮추세요.',{uni:1,need:'cable',alt:['plank']}),
hangknee: X('행잉 니 레이즈','body','core',0,['복근'],[],['바에 매달려 어깨를 끌어내립니다.','골반을 말아 무릎을 배까지 올립니다.','흔들리지 않게 천천히 내립니다.'],'다리만 들지 말고 골반까지 말아 올리세요.',{need:'pullbar',risk:['shoulder'],alt:['plank']}),
backext: X('백 익스텐션','body','hinge',0,['허리','둔근'],['햄스트링'],['패드를 골반 바로 아래에 맞춥니다.','엉덩이를 접어 상체를 내립니다.','몸이 일직선이 될 때까지만 올라옵니다.'],'위에서 허리를 뒤로 꺾지 마세요.',{need:'backext',risk:['back'],alt:['plank']}),
neckflex: X('목 앞으로 굽히기','neck','neck',0,['목'],[],['벤치에 누워 이마에 수건과 가벼운 원판을 올립니다.','턱을 당기며 천천히 고개를 듭니다.','천천히 내립니다.'],'저리거나 아프면 바로 멈추세요. 뻐근한 정도까지만 합니다.',{risk:['neck'],alt:['plank']}),
neckext: X('목 뒤로 펴기','neck','neck',0,['목'],['승모'],['벤치에 엎드려 뒤통수에 수건과 가벼운 원판을 얹습니다.','고개를 천천히 내립니다.','목이 등과 일직선이 될 때까지 듭니다.'],'뒤로 과하게 젖히지 마세요.',{risk:['neck'],alt:['plank']}),
neckside: X('목 옆으로 굽히기','neck','neck',0,['목'],[],['옆으로 누워 머리 옆에 수건과 가벼운 원판을 댑니다.','귀를 어깨 쪽으로 천천히 올립니다.','천천히 내리고 반대쪽도 합니다.'],'양쪽 횟수를 똑같이 맞추세요.',{uni:1,risk:['neck'],alt:['plank']}),
boxjump: X('박스 점프','body','power',0,['둔근','대퇴사두'],['종아리'],['팔을 뒤로 보내며 살짝 앉습니다.','한 번에 힘껏 뛰어 박스 위에 부드럽게 착지합니다.','내려올 때는 한 발씩 걸어서 내려옵니다.'],'지치면 높이가 아니라 횟수를 줄이세요.',{need:'box',risk:['knee','back'],alt:['jumpsquat','medslam']}),
jumpsquat: X('점프 스쿼트','body','power',0,['둔근','대퇴사두'],['종아리'],['맨몸으로 반쯤 앉습니다.','팔을 휘둘러 최대한 높이 뜁니다.','무릎을 굽혀 조용히 착지하고 자세를 다시 잡습니다.'],'매 회 전력으로, 숨이 차면 더 쉬세요.',{risk:['knee','back'],alt:['medslam','plyopush']}),
medslam: X('메디신볼 슬램','ball','power',0,['복근','등'],['둔근'],['공을 머리 위로 끝까지 듭니다.','몸 전체를 접으며 바닥에 힘껏 내리꽂습니다.','공을 잡아 자세를 다시 잡고 반복합니다.'],'허리를 말아 줍지 말고 앉아서 잡으세요.',{need:'medball',risk:['shoulder','back'],alt:['plyopush','pushup']}),
medrot: X('메디신볼 회전 던지기','ball','power',0,['복근'],['둔근','어깨 앞'],['벽에 옆으로 서서 공을 뒷골반 쪽에 둡니다.','뒷발을 돌리며 골반부터 먼저 회전합니다.','벽에 힘껏 던지고 받습니다. 양쪽 모두 합니다.'],'팔로만 던지지 말고 펀치처럼 골반으로 치세요.',{uni:1,need:'medball',risk:['back','shoulder'],alt:['plyopush','pallof']}),
plyopush: X('폭발 푸시업','body','power',0,['가슴','삼두'],['복근'],['푸시업 자세에서 천천히 내려갑니다.','손이 바닥에서 뜰 만큼 힘껏 밉니다.','팔꿈치를 굽혀 부드럽게 받습니다.'],'어려우면 벤치에 손을 짚고 하세요.',{risk:['shoulder'],alt:['pushup','jumpsquat']}),
farmer: X('파머스 워크','carry','carry',.7,['승모','전완'],['복근'],['무거운 덤벨을 양손에 듭니다.','가슴을 펴고 짧은 걸음으로 걷습니다.','시간이 끝날 때까지 놓치지 않습니다.'],'몸이 한쪽으로 기울면 무게를 낮추세요.',{risk:['back'],alt:['plank']}),
shadow: X('섀도복싱 라운드','round','cond',0,['심폐'],['어깨 앞','복근'],['가드를 올리고 가볍게 스텝을 밟습니다.','잽·크로스·훅에 킥과 레벨 체인지를 섞습니다.','마지막 30초는 속도를 최대로 올립니다.'],'손이 내려가면 속도를 늦추고 가드부터 잡으세요.',{alt:['bikeint']}),
sprawl: X('스프롤 인터벌','round','cond',0,['심폐'],['가슴','대퇴사두'],['파이팅 자세에서 손을 짚고 다리를 뒤로 던집니다.','골반을 바닥 쪽으로 눌러 버팁니다.','바로 일어나 가드 자세로 돌아옵니다.'],'허리만 꺾지 말고 골반 전체를 내리세요.',{risk:['shoulder','back','knee'],alt:['bikeint','shadow']}),
bikeint: X('자전거 인터벌','round','cond',0,['심폐'],['대퇴사두'],['안장을 골반 높이에 맞춥니다.','운동 구간은 말하기 어려울 만큼 강하게 밟습니다.','쉬는 구간은 가볍게 계속 돌립니다.'],'첫 회부터 전력으로 하면 뒤가 무너집니다.',{alt:['shadow']}),
walk: X('경사 걷기','time','cond',0,['심폐'],['종아리'],['트레드밀 경사 10~12%, 시속 5~5.5km로 맞춥니다.','손잡이를 놓고 걷습니다.','말은 할 수 있을 만큼 숨찬 정도를 유지합니다.'],'손잡이에 매달리면 효과가 크게 줄어듭니다.',{alt:['bikeint']}),
};
const EQUIP = { rack:'바벨·랙', cable:'케이블', trapbar:'트랩바', legpress:'레그프레스', legmachine:'레그컬·레그 익스텐션', chestpress:'체스트 프레스 머신', csrow:'가슴 받침 로우 머신', pecdeck:'펙덱', pullbar:'풀업 바', backext:'백 익스텐션 벤치', box:'점프 박스', medball:'메디신볼' };
const PAIN = { shoulder:'어깨', back:'허리', knee:'무릎', neck:'목' };
// item = [exercise, sets, low, high, rest seconds, keep-when-short]; time/round items use seconds in low/high
const D = (name, note, items) => ({ name, note, items });
const PROGRAMS = [
{ id:'gym_fighter', mode:'gym', name:'MMA 선수 몸매', per:3, tag:'주 3회', desc:'도장 없이 헬스만으로 선수 같은 겉모습을 만듭니다. 등·어깨·승모·목을 먼저 키우고, 가슴·하체는 유지할 만큼만 합니다.', days:[
 D('등·어깨','넓은 등과 어깨 라인, 스쿼트',[['boxjump',3,3,5,90,1],['latpull',4,6,10,120,1],['squat',3,5,8,150,1],['incdb',3,8,12,120],['lateral',3,12,20,60,1],['facepull',2,12,20,60],['pallof',2,8,10,45],['curl',2,10,15,60],['neckflex',2,15,20,45,1]]),
 D('로우·승모','두꺼운 등과 승모, 엉덩이 힘',[['medrot',3,4,5,90,1],['csrow',4,8,12,120,1],['rdl',3,6,10,150,1],['dbsp',3,8,12,120],['shrug',3,10,15,75,1],['lateral',2,12,20,60],['hangknee',2,10,15,60],['pushdown',2,10,15,60],['neckext',2,15,20,45,1]]),
 D('풀업·벤치','선수 상체와 악력',[['plyopush',3,4,5,90,1],['pullup',4,6,10,120,1],['bench',3,6,8,150,1],['bulgarian',3,8,10,90],['lateral',3,12,20,60,1],['reardelt',2,12,20,60],['farmer',3,30,40,75],['neckside',2,15,15,45,1]])]},
{ id:'gym_full', mode:'gym', name:'전신 A·B', per:3, tag:'주 3회', desc:'매번 전신을 해서 한 번 빠져도 주간 균형이 덜 무너집니다.', days:[
 D('전신 A','스쿼트·벤치 중심',[['squat',3,6,8,150],['bench',3,6,8,150],['row',3,8,10,120],['rdl',2,8,10,120],['lateral',3,12,15,60],['facepull',2,12,15,60],['plank',2,40,60,60]]),
 D('전신 B','데드리프트·프레스 중심',[['deadlift',3,5,6,180],['ohp',3,6,8,150],['latpull',3,8,10,120],['incdb',3,8,12,120],['legcurl',2,10,12,90],['curl',2,10,12,60],['pushdown',2,10,12,60],['extrot',2,12,15,60]])]},
{ id:'gym_ul', mode:'gym', name:'상체·하체 분할', per:4, tag:'주 4회', desc:'부위마다 주 2번 자극하면서 세트를 더 넣습니다.', days:[
 D('상체 1','벤치·로우',[['bench',3,6,8,150],['csrow',3,8,10,120],['dbsp',3,8,12,120],['latpull',3,8,12,120],['lateral',3,12,20,60],['ohtri',2,10,15,60],['inccurl',2,10,15,60]]),
 D('하체 1','스쿼트',[['squat',4,5,8,180],['rdl',3,8,10,150],['legpress',3,10,12,120],['legcurl',3,10,15,90],['calf',3,10,15,60],['hangknee',2,10,15,60]]),
 D('상체 2','풀업·인클라인',[['pullup',3,6,10,150],['incdb',3,8,12,120],['cablerow',3,8,12,120],['lateral',3,12,20,60],['facepull',2,12,20,60],['pushdown',2,10,15,60],['curl',2,8,12,60]]),
 D('하체 2','데드리프트',[['deadlift',3,4,6,180],['bulgarian',3,8,10,120],['hipthrust',3,8,12,120],['legext',2,12,15,75],['legcurl',2,10,15,75],['plank',2,40,60,60]])]},
{ id:'gym_ppl', mode:'gym', name:'밀기·당기기·하체', per:3, tag:'주 3~6회', desc:'한 번에 비슷한 근육을 몰아서 합니다. 주 5~6회일 때 특히 맞습니다.', days:[
 D('밀기','가슴·어깨·삼두',[['bench',4,6,8,150],['dbsp',3,8,12,120],['incdb',3,8,12,120],['lateral',4,12,20,60],['pushdown',3,10,15,60],['ohtri',2,10,15,60]]),
 D('당기기','등·이두·승모',[['pullup',3,6,10,150],['row',3,8,10,120],['latpull',3,10,12,120],['reardelt',3,12,20,60],['shrug',3,10,15,75],['inccurl',3,10,15,60]]),
 D('하체','허벅지·엉덩이',[['squat',4,5,8,180],['rdl',3,8,10,150],['legpress',3,10,12,120],['legcurl',3,10,15,90],['calf',3,10,15,60],['plank',2,40,60,60]])]},
{ id:'mma_solo', mode:'mma', name:'MMA 체력 만들기', per:3, tag:'주 3회 · 도장 안 다닐 때', desc:'폭발력, 근력, 라운드 체력을 헬스장에서 모두 챙깁니다.', days:[
 D('파워 + 하체','태클과 킥의 힘',[['boxjump',4,3,5,120,1],['squat',4,4,6,180,1],['pullup',3,6,10,150],['rdl',3,6,8,150],['pallof',2,8,10,60],['neckext',2,15,20,60,1]]),
 D('파워 + 상체','펀치와 클린치의 힘',[['medrot',4,4,5,90,1],['bench',4,4,6,180,1],['csrow',3,6,10,120],['dbsp',3,8,10,120],['facepull',2,12,15,60],['hangknee',2,10,15,60],['neckflex',2,15,20,60,1]]),
 D('근력 + 라운드','3분 라운드 체력',[['trapbar',3,3,5,180,1],['medslam',3,5,6,90],['farmer',3,30,40,90],['shadow',3,180,180,60,1],['sprawl',6,20,20,40,1]])]},
{ id:'mma_combo', mode:'mma', name:'MMA 병행 근력', per:3, tag:'주 3회 · 도장 다닐 때', desc:'도장 수업이 다음 날 있어도 버틸 수 있게 가벼운 날을 끼웠습니다.', days:[
 D('상체 A','등·어깨 우선',[['latpull',3,6,10,150,1],['incdb',3,8,12,120],['csrow',3,8,12,120],['lateral',3,12,20,75],['reardelt',2,12,20,60],['ohtri',2,10,15,60],['inccurl',2,10,15,60],['neckflex',2,15,20,60,1],['neckext',2,15,20,60],['pallof',2,8,10,60]]),
 D('가벼운 전신','하체는 무겁게 하지 않기',[['dbsp',3,8,12,120,1],['dbrow',3,10,12,105],['shrug',3,10,15,90],['cablelat',3,15,20,60],['goblet',2,10,10,90],['backext',2,12,15,60],['neckside',2,15,15,60,1],['hangknee',2,10,15,60]]),
 D('하체 + 상체 B','폭발력부터',[['boxjump',3,3,5,105,1],['squat',4,5,8,180,1],['rdl',3,6,10,150],['legcurl',3,10,15,90],['bench',3,6,10,150],['latpull',2,6,10,120],['bbshrug',2,10,15,90],['neckext',2,15,20,60],['pallof',2,8,10,60]])]},
];
const num = v => (v === null || v === undefined || v === '' || !isFinite(+v)) ? null : +v;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const r1 = v => Math.round(v * 10) / 10;
function body(p) {
  const h = num(p.height) / 100, w = num(p.weight), bmi = w / (h * h), male = p.sex !== 'f';
  let bf = num(p.bf), smm = num(p.smm);
  const estimated = smm === null;
  // Deurenberg 1991 body-fat estimate from BMI, used only when no measurement exists
  if (bf === null) bf = clamp(1.2 * bmi + .23 * (num(p.age) || 30) - (male ? 10.8 : 0) - 5.4, 5, 55);
  const ffm = w * (1 - bf / 100);
  if (smm === null) smm = ffm * (male ? .56 : .54);
  return { bmi: r1(bmi), bf: r1(bf), ffm: r1(ffm), smm: r1(smm), estimated, protein: Math.round(w * 2 / 5) * 5 };
}
/* Lean "fighter" look: 12~14% body fat at the present fat-free mass, losing .5~1% of body weight a week.
   Male fighter data only, so nothing is returned for women. */
function goal(p, log) {
  if (p.sex === 'f') return null;
  const ref = (log || []).filter(b => num(b.bf) !== null).pop(), b = body(p), w = num(p.weight);
  const ffm = ref ? ref.weight * (1 - ref.bf / 100) : b.ffm, lo = r1(ffm / .88), hi = r1(ffm / .86), pace = [r1(w * .05) / 10, r1(w * .1) / 10];
  return { lo, hi, bf: r1((1 - ffm / w) * 100), left: [r1(Math.max(0, w - hi)), r1(Math.max(0, w - lo))], pace, weeks: [Math.floor((w - hi) / pace[1]), Math.ceil((w - lo) / pace[0])], done: w <= hi + .05, estimated: !ref && num(p.bf) === null };
}
/* Weekly change from the last 28 days of weigh-ins (least squares). Needs 10 days. */
function pace(log) {
  const l = (log || []).filter(b => num(b.weight) !== null), e = l[l.length - 1]; if (!e) return null;
  const v = l.filter(b => e.date - b.date <= 28 * 864e5); if (e.date - v[0].date < 10 * 864e5) return null;
  const x = v.map(b => (b.date - e.date) / 6048e5), mx = x.reduce((a, b) => a + b) / x.length, my = v.reduce((a, b) => a + +b.weight, 0) / v.length;
  const k = x.reduce((a, q, i) => a + (q - mx) * (v[i].weight - my), 0) / x.reduce((a, q) => a + (q - mx) ** 2, 0), loss = -k / e.weight;
  return { kg: Math.round(k * 100) / 100, state: loss > .0101 ? 'fast' : loss < .0033 ? 'slow' : 'ok' };
}
const LEVEL = [.6, .8, 1, 1.2], LAYOFF = [1, .95, .88, .8];
// Typical share of fat-free mass per limb on segmental reports; the ratio only nudges the start by up to 15%.
function segment(p, grp, ffm) {
  const pair = (a, b, share) => { a = num(a); b = num(b); return a && b ? clamp((a + b) / 2 / (ffm * share), .85, 1.15) : 1; };
  return grp === 'leg' || grp === 'hinge' ? pair(p.legL, p.legR, .15) : ['push', 'press', 'pull', 'arm'].includes(grp) ? pair(p.armL, p.armR, .057) : 1;
}
function start(ex, p) {
  const e = EX[ex], b = body(p);
  return e.k * b.smm * (LEVEL[p.level] ?? .8) * (LAYOFF[p.layoff] ?? 1) * segment(p, e.grp, b.ffm);
}
const STEP = { bar: [2.5, 20], db: [2, 2], cable: [2.5, 2.5], stack: [5, 5], plate: [5, 10], carry: [2, 4], neck: [1.25, 1.25], ball: [1, 3] };
const step = ex => EX[ex].inc || (STEP[EX[ex].type] || [0])[0];
function round(ex, w) {
  const s = STEP[EX[ex].type]; if (!s) return 0;
  const min = EX[ex].light ? 10 : s[1];
  return Math.max(min, Math.floor(w / s[0] + 1e-6) * s[0]);
}
const loaded = ex => !!STEP[EX[ex].type];
const e1rm = (w, r, rir) => w * (1 + (r + (rir ?? 2)) / 30);
const forReps = (m, r, rir) => m / (1 + (r + rir) / 30);
function plates(total, bar = 20) {
  let left = (total - bar) / 2; const out = [];
  for (const p of [25, 20, 15, 10, 5, 2.5, 1.25]) while (left >= p - 1e-6) { out.push(p); left -= p; }
  return out;
}
const DAY = 864e5;
function last(ex, hist) {
  for (let i = hist.length - 1; i >= 0; i--) {
    const it = hist[i].items.find(x => x.ex === ex && x.sets.length);
    if (it) return { ...it, date: hist[i].date };
  }
  return null;
}
const best = it => Math.max(0, ...it.sets.filter(s => s.w > 0 && s.r > 0).map(s => e1rm(s.w, s.r, s.rir)));
function calibration(ex, p, hist, now) {
  const seen = new Set(), v = [];
  for (let i = hist.length - 1; i >= 0 && v.length < 4; i--) {
    if (now - hist[i].date > 120 * DAY) break;
    for (const it of hist[i].items) {
      const e = EX[it.ex];
      if (!e || !e.k || e.type === 'carry' || seen.has(it.ex) || e.grp !== EX[ex].grp) continue;
      const b = best(it); if (b) { seen.add(it.ex); v.push(b / start(it.ex, p)); }
    }
  }
  return v.length ? clamp(v.reduce((a, b) => a + b) / v.length, .4, 1.8) : null;
}
/* Returns {w, r, why}. why: first | calib | up | hold | down | back | body | fixed */
function suggest(ex, p, hist, g, now) {
  const e = EX[ex], l = last(ex, hist); now = now || (hist.length ? hist[hist.length - 1].date : Date.now());
  if (e.type === 'round') return { w: 0, r: g.lo, why: 'fixed' };
  const reps = l ? l.sets.map(s => s.r) : [];
  const more = () => clamp(Math.min(...reps) + (e.type === 'time' || e.type === 'carry' ? 5 : 1), g.lo, g.hi);
  if (!loaded(ex)) return { w: 0, r: l ? more() : g.lo, why: l ? 'body' : 'first' };
  if (!l) {
    if (e.type === 'neck') return { w: 2.5, r: g.lo, why: 'first' };
    if (e.type === 'ball') return { w: 5, r: g.lo, why: 'first' };
    if (e.type === 'carry') return { w: round(ex, start(ex, p) * .8), r: g.lo, why: 'first' };
    const c = calibration(ex, p, hist, now);
    return { w: round(ex, forReps(start(ex, p) * (c ?? 1) * (c ? .95 : .9), g.lo + 1, g.rir)), r: g.lo, why: c ? 'calib' : 'first' };
  }
  const w = l.sets[l.sets.length - 1].w, up = n => { const s = step(ex); return Math.max(round(ex, w + s * n), w + STEP[e.type][0]); };
  const rirs = l.sets.map(s => s.rir ?? g.rir), rir = Math.min(...rirs);
  if (now - l.date > 21 * DAY) return { w: Math.min(w, round(ex, w * .9)), r: g.lo, why: 'back' };
  if (['carry', 'neck', 'ball'].includes(e.type)) return Math.min(...reps) >= g.hi && rir >= 1 ? { w: up(1), r: g.lo, why: 'up' } : { w, r: more(), why: 'hold' };
  const changed = l.lo ? l.lo !== g.lo || l.hi !== g.hi : (Math.max(...reps) < g.lo && rir >= 2) || Math.min(...reps) > g.hi + 2;
  if (changed) return { w: round(ex, forReps(best(l), g.lo + 1, g.rir)), r: g.lo, why: 'calib' };
  if (reps.every(r => r >= g.hi) && rir >= 1) return { w: up(rir >= g.rir + 2 ? 2 : 1), r: g.lo, why: 'up' };
  if (reps.filter(r => r < g.lo).length >= 2) return { w: Math.min(w, round(ex, w * .93)), r: g.lo, why: 'down' };
  return { w, r: clamp(Math.min(...reps) + 1, g.lo, g.hi), why: 'hold' };
}
/* Weight for the next set, from the set just finished. */
function nextSet(ex, s, g) {
  if (!loaded(ex) || ['carry', 'neck', 'ball'].includes(EX[ex].type)) return s.w;
  const ideal = forReps(e1rm(s.w, s.r, s.rir), (g.lo + g.hi) / 2, g.rir), st = STEP[EX[ex].type][0];
  if (s.r < g.lo && s.rir <= g.rir) return Math.min(Math.max(round(ex, s.w - st), round(ex, s.w * .85)), Math.max(round(ex, s.w * .85), round(ex, ideal)));
  if (s.r >= g.hi && s.rir >= Math.min(4, g.rir + 2)) return clamp(round(ex, ideal), s.w + st, Math.max(s.w + st, round(ex, s.w * 1.15)));
  return s.w;
}
function warmup(ex, w) {
  if (EX[ex].type !== 'bar' && EX[ex].type !== 'plate' || w < 40) return [];
  const out = [], bar = EX[ex].type === 'bar';
  if (bar) out.push({ w: 20, r: 10 });
  for (const [f, r] of [[.5, 5], [.7, 3], [.85, 1]]) { const x = round(ex, w * f); if (x < w && x > (out.length ? out[out.length - 1].w : 0)) out.push({ w: x, r }); }
  return out;
}
function phase(done, per) {
  const week = Math.floor(done / per) % 6;
  return { week: week + 1, rir: week < 2 || week === 5 ? 3 : 2, deload: week === 5 };
}
const unit = ex => ['time', 'carry', 'round'].includes(EX[ex].type) ? 'sec' : 'rep';
function itemSec(i) {
  const e = EX[i.ex], work = unit(i.ex) === 'sec' ? i.hi : i.hi * 3.5;
  return i.sets * (work * (e.uni ? 2 : 1) + i.rest) - i.rest + 60;
}
const duration = items => Math.round((items.reduce((a, i) => a + itemSec(i), 0) + 300) / 60);
function swap(ex, bad, used) {
  const q = [...(EX[ex].alt || [])], seen = new Set([ex]);
  while (q.length) { const a = q.shift(); if (seen.has(a)) continue; seen.add(a); if (!bad(a) && !used.has(a)) return a; q.push(...(EX[a].alt || [])); }
  return null;
}
// Keep rep ranges sensible when an exercise is replaced by one counted differently.
function fit(from, to, i) {
  if (unit(from) === unit(to) && EX[from].type !== 'round' && EX[to].type !== 'round') return i;
  if (EX[to].type === 'round') return EX[from].type === 'round' ? i : { ...i, sets: 6, lo: 30, hi: 30, rest: 60 };
  return unit(to) === 'sec' ? { ...i, lo: 30, hi: 45 } : { ...i, lo: 10, hi: 15 };
}
function build(pid, di, o = {}) {
  const P = PROGRAMS.find(x => x.id === pid), day = P.days[di], ph = phase(o.done || 0, P.per);
  const cond = o.cond ?? 1, no = o.noEquip || [], pain = o.pain || [];
  const bad = ex => no.includes(EX[ex].need) || (EX[ex].risk || []).some(r => pain.includes(r));
  let src = (o.custom || day.items).map(a => ({ ex: a[0], sets: a[1], lo: a[2], hi: a[3], rest: a[4], key: !!a[5] }));
  const used = new Set(src.filter(i => !bad(i.ex)).map(i => i.ex)), items = [];
  for (let i of src) {
    if (bad(i.ex)) { const a = swap(i.ex, bad, used); if (!a) continue; used.add(a); i = { ...fit(i.ex, a, i), ex: a, from: i.ex }; }
    const strength = !['power', 'cond', 'neck'].includes(EX[i.ex].grp);
    i.rir = ph.rir + (cond === 0 ? 1 : 0);
    if (ph.deload) i.sets = Math.ceil(i.sets / 2); else if (cond === 0 && i.sets > 2 && (strength || EX[i.ex].grp === 'cond')) i.sets--;
    items.push(i);
  }
  if (!items.length) items.push({ ex: 'walk', sets: 1, lo: 1200, hi: 1200, rest: 0, rir: 3 });
  const lim = o.minutes || 90;
  while (duration(items) > lim && items.length > 3) {
    let n = items.length - 1; while (n > 0 && items[n].key) n--;
    items.splice(n > 0 ? n : items.length - 1, 1);
  }
  for (let n = items.length - 1; duration(items) > lim + 5 && n >= 0; n--) while (items[n].sets > 2 && duration(items) > lim + 5) items[n].sets--;
  if (o.cardio && !items.some(i => EX[i.ex].grp === 'cond')) items.push({ ex: 'walk', sets: 1, lo: 1200, hi: 1200, rest: 0, rir: 3, cardio: 1 });
  return { pid, di, title: day.name, note: day.note, phase: ph, items };
}
function volume(hist, now) {
  const v = {};
  for (const h of hist) if (now - h.date < 7 * DAY && h.date <= now) for (const it of h.items) {
    const e = EX[it.ex]; if (!e || ['cond', 'power', 'carry'].includes(e.grp)) continue;
    for (const m of e.m) v[m] = (v[m] || 0) + it.sets.length;
    for (const m of e.s) v[m] = (v[m] || 0) + it.sets.length / 2;
  }
  return v;
}
/* What the user's own log says. Only sessions without a gap over 21 days are compared, and only from the 4th one on. */
function habits(hist, now) {
  const by = {}, days = {}, drop = [], skip = []; let tracked = 0;
  for (const h of hist) if (h.date <= now && now - h.date < 90 * DAY) {
    for (const it of h.items) { const b = EX[it.ex] ? best(it) : 0; if (b) (by[it.ex] = by[it.ex] || []).push([h.date, b]); }
    if (Array.isArray(h.skip)) (days[h.pid + ':' + h.di] = days[h.pid + ':' + h.di] || []).push(h.skip);
  }
  for (const ex in by) {
    let v = by[ex]; for (let i = v.length - 1; i > 0; i--) if (v[i][0] - v[i - 1][0] > 21 * DAY) { v = v.slice(i); break; }
    if (v.length < 4 || now - v[v.length - 1][0] > 21 * DAY) continue; tracked++;
    const [a, b, c, d] = v.slice(-4).map(x => x[1]), pct = Math.round((1 - (c + d) / (a + b)) * 100); if (pct >= 5) drop.push({ ex, pct });
  }
  for (const k in days) { const l = days[k].slice(-4); for (const ex of new Set(l.flat())) { const n = l.filter(x => x.includes(ex)).length; if (EX[ex] && n >= 2 && !skip.some(x => x.ex === ex)) skip.push({ ex, n, of: l.length }); } }
  return { tracked, kept: tracked - drop.length, drop: drop.sort((a, b) => b.pct - a.pct), skip: skip.sort((a, b) => b.n - a.n) };
}
/* Characters of the new number; o = the old character it replaces. The shared beginning has no o and stays still. */
function digits(from, to) {
  let same = true; return [...String(to)].map((c, i) => { const o = String(from)[i] ?? ''; if (o !== c) same = false; return same ? { c } : { c, o }; });
}
function imbalance(p) {
  const out = [];
  for (const [n, x, y] of [['팔', p.armL, p.armR], ['다리', p.legL, p.legR]]) {
    const a = num(x), b = num(y);
    if (a && b && Math.abs(a - b) / Math.max(a, b) >= .1) out.push({ part: n, weak: a < b ? '왼쪽' : '오른쪽', pct: Math.round(Math.abs(a - b) / Math.max(a, b) * 100) });
  }
  return out;
}
const api = { EX, EQUIP, PAIN, PROGRAMS, goal, pace, body, start, round, step, loaded, e1rm, forReps, plates, last, best, suggest, nextSet, warmup, phase, unit, duration, swap, fit, build, volume, habits, digits, imbalance, num, clamp, STEP };
if (typeof module !== 'undefined' && module.exports) { for (const k in EX) EX[k].fig = k; module.exports = api; } else { for (const k in EX) EX[k].fig = k; root.Core = api; }
})(typeof window !== 'undefined' ? window : globalThis);
