// Word library: biology-themed nouns, grouped by category.
// Add or remove words freely; keep each list comma-separated.
// Changing a list changes which word a party code deals, so everyone
// in a party should be on the same version of the site.
window.WORDS = {
  "Mammals": "elephant,giraffe,kangaroo,camel,bat,hedgehog,squirrel,platypus,sloth,armadillo,pangolin,porcupine,koala,tiger,zebra,rhinoceros,hippopotamus,gorilla,orangutan,lemur,red panda,otter,beaver,mole,anteater,meerkat,warthog,moose,bison,llama,polar bear,wolf,fox,skunk,raccoon,chipmunk,naked mole rat,wombat,tapir,okapi,aardvark,hyena,leopard,yak,capybara",
  "Birds": "penguin,flamingo,owl,peacock,parrot,ostrich,hummingbird,toucan,pelican,woodpecker,kiwi,eagle,vulture,swan,crow,puffin,kingfisher,albatross,emu,hornbill,heron,stork,sparrow,pigeon,cockatoo,weaver bird,roadrunner,hen,turkey,seagull",
  "Bugs": "butterfly,dragonfly,ant,honeybee,beetle,ladybird,grasshopper,locust,mosquito,firefly,praying mantis,cockroach,termite,stick insect,caterpillar,moth,hawkmoth,fruit fly,dung beetle,cicada,scorpion,tarantula,centipede,millipede,earthworm,snail,slug,leech,tick,wasp,stag beetle,water strider,flea,silkworm,woodlouse",
  "Sea life": "octopus,shark,whale,jellyfish,crab,starfish,seahorse,squid,lobster,dolphin,sea turtle,clownfish,pufferfish,stingray,coral,sea urchin,anglerfish,eel,walrus,seal,narwhal,manatee,oyster,barnacle,hermit crab,sea anemone,swordfish,hammerhead shark,krill,sea cucumber,nautilus,blue whale,sea otter,lionfish,plankton",
  "Reptiles & amphibians": "crocodile,tortoise,cobra,chameleon,frog,iguana,gecko,komodo dragon,salamander,axolotl,python,rattlesnake,toad,alligator,tadpole,newt,frilled lizard,king cobra,gharial,poison dart frog",
  "Plants & fungi": "sunflower,cactus,mushroom,venus flytrap,bamboo,oak tree,lotus,rose,fern,moss,pine cone,coconut palm,banyan tree,dandelion,seaweed,orchid,tulip,pitcher plant,baobab,mango tree,acorn,seed,pollen,root,leaf,thorn,lichen,algae,ivy,water lily,tumbleweed,mould,tree rings,neem tree,jasmine",
  "Body & cells": "heart,brain,lungs,skeleton,skull,eye,ear,tooth,tongue,kidney,stomach,spine,rib cage,blood,muscle,neuron,DNA,cell,chromosome,bacteria,virus,red blood cell,sperm,egg cell,mitochondria,antenna,feather,fin,claw,beak,tail,shell,wing,horn,tentacle,fang,gill,scales,whiskers,hoof",
  "Prehistoric": "dinosaur,T. rex,triceratops,stegosaurus,pterodactyl,velociraptor,brachiosaurus,mammoth,sabre-toothed tiger,trilobite,ammonite,fossil,dodo,megalodon,ankylosaurus,archaeopteryx,dinosaur egg,amber,woolly rhino,giant sloth",
  "Habitats": "rainforest,coral reef,desert,savanna,mangrove,swamp,tundra,cave,pond,beehive,anthill,termite mound,bird nest,spider web,burrow,cocoon,beaver dam,rock pool,deep sea,volcano island,glacier,meadow,river delta,kelp forest,compost heap"
};
for (const k in window.WORDS) window.WORDS[k] = window.WORDS[k].split(",");
