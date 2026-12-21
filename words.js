// Word library: everyday nouns anyone would recognise and could draw.
// Add or remove words freely; keep each list comma-separated.
// Changing a list changes which word a party code deals, so everyone
// in a party should be on the same version of the site.
// (At most 15 categories: the party code has room for 16 including "Mixed".)
window.WORDS = {
  "Animals": "dog,cat,cow,horse,elephant,lion,tiger,monkey,giraffe,zebra,camel,rabbit,mouse,snake,frog,fish,shark,whale,dolphin,turtle,crab,octopus,penguin,owl,parrot,duck,chicken,peacock,butterfly,bee,spider,ant,snail,bear,kangaroo,crocodile,pig,sheep,goat,donkey",
  "Food & drink": "pizza,burger,banana,apple,mango,watermelon,grapes,pineapple,orange,strawberry,carrot,tomato,onion,potato,corn,egg,bread,cake,ice cream,chocolate,cookie,donut,popcorn,sandwich,noodles,rice,dosa,samosa,cheese,coconut,lemon,coffee,tea,milk,juice,lollipop,candy,soup,chilli,cupcake",
  "At home": "chair,table,bed,sofa,lamp,clock,door,window,mirror,pillow,blanket,television,fridge,fan,bucket,broom,toothbrush,comb,towel,soap,spoon,fork,knife,plate,cup,bottle,teapot,pan,key,lock,candle,bathtub,umbrella,scissors,ladder,photo frame,curtain,doorbell,washing machine,dustbin",
  "Clothes": "hat,cap,shoe,sock,shirt,t-shirt,trousers,shorts,dress,skirt,jacket,raincoat,sweater,scarf,gloves,belt,tie,glasses,sunglasses,watch,ring,necklace,earrings,crown,backpack,handbag,wallet,slippers,boots,helmet,saree,bow tie,pyjamas,swimsuit,mask",
  "Getting around": "car,bus,bicycle,motorbike,train,aeroplane,helicopter,boat,ship,rocket,truck,taxi,auto rickshaw,ambulance,fire engine,police car,tractor,scooter,skateboard,submarine,hot air balloon,canoe,tram,metro,road,bridge,traffic light,petrol pump,parachute,wheel,steering wheel,anchor,tyre,zebra crossing,bus stop",
  "Places": "house,school,hospital,airport,railway station,beach,park,zoo,farm,temple,castle,lighthouse,library,cinema,restaurant,supermarket,market,playground,swimming pool,museum,stadium,bank,post office,church,mosque,tent,igloo,hut,tower,palace,village,city,island,desert,jungle,mountain,river,waterfall,cave,volcano",
  "Nature & sky": "sun,moon,star,cloud,rain,rainbow,lightning,snow,snowman,wind,tree,flower,leaf,grass,rose,sunflower,cactus,mushroom,forest,lake,sea,wave,sand,rock,fire,ice,planet,earth,comet,sunset,storm,fog,puddle,shell,feather",
  "Body": "eye,ear,nose,mouth,teeth,tongue,hand,finger,thumb,foot,toe,knee,elbow,hair,beard,moustache,head,heart,brain,bone,skeleton,shoulder,neck,lips,eyebrow,fingernail,belly button,footprint,fist,smile",
  "Sports & play": "football,cricket bat,tennis racket,basketball,ball,kite,balloon,doll,teddy bear,yo-yo,puzzle,chess,dice,playing cards,swing,slide,see-saw,trophy,medal,goal,whistle,skipping rope,marbles,frisbee,bowling pin,boxing gloves,shuttlecock,goggles,skates,carrom board,snakes and ladders,video game,joystick,dart board,surfboard",
  "Jobs & people": "doctor,nurse,teacher,police officer,firefighter,chef,farmer,pilot,astronaut,artist,singer,dancer,photographer,postman,painter,carpenter,tailor,barber,clown,magician,king,queen,pirate,soldier,scientist,footballer,cricketer,baby,grandmother,bride,cowboy,driver,shopkeeper,lifeguard,waiter",
  "Things & gadgets": "phone,laptop,camera,headphones,microphone,guitar,drum,piano,violin,flute,book,pencil,pen,eraser,ruler,notebook,calculator,torch,battery,lightbulb,remote,radio,robot,computer mouse,keyboard,printer,charger,map,globe,telescope,magnifying glass,hammer,screwdriver,paintbrush,envelope,gift,newspaper,calendar,clock tower,hourglass",
  "Festivals & fun": "birthday cake,party hat,fireworks,diya,rangoli,christmas tree,santa claus,sparkler,pumpkin,ghost,cracker,lantern,wedding,garland,band,circus,magic wand,treasure chest,pinata,confetti,carnival,ferris wheel,roller coaster,merry-go-round,ice cream van,cotton candy,photo booth,dance floor,costume,invitation card"
};
for (const k in window.WORDS) window.WORDS[k] = window.WORDS[k].split(",");
