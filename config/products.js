
"use strict";

// ========================================
// EVORIN PRODUCT CATALOGUE
// ========================================

const products = {

    crest: {
        id: "crest",
        name: "CREST",
        description: "A bold and sophisticated fragrance for a confident presence.",
        notes: "Pineapple, Bergamot, Blackcurrant, Oakmoss",
        price: 8500,
        image: "/images/crest.png"
    },

    bleu: {
        id: "bleu",
        name: "BLEU DE CHANEL",
        description: "A fresh and elegant fragrance with a modern character.",
        notes: "Citrus, Ginger, Cedarwood, Sandalwood",
        price: 7500,
        image: "/images/blue.png"
    },

    sauvage: {
        id: "sauvage",
        name: "SAUVAGE",
        description: "A powerful fragrance inspired by freshness and nature.",
        notes: "Bergamot, Pepper, Lavender, Ambroxan",
        price: 8000,
        image: "/images/suavage.png"
    },

    noir: {
        id: "noir",
        name: "NOIR",
        description: "A deep and refined fragrance for evening occasions.",
        notes: "Vanilla, Amber, Patchouli, Musk",
        price: 9000,
        image: "/images/noir.png"
    },

    royaloud: {
        id: "royaloud",
        name: "ROYAL OUD",
        description: "A warm and luxurious fragrance with a rich character.",
        notes: "Oud, Saffron, Rose, Sandalwood",
        price: 10000,
        image: "/images/royaloud.png"
    },

    velvet: {
        id: "velvet",
        name: "VELVET",
        description: "A smooth and graceful fragrance with a memorable finish.",
        notes: "Jasmine, Rose, Vanilla, White Musk",
        price: 8800,
        image: "/images/velvet.png"
    }

};


// ========================================
// EXPORT PRODUCTS
// ========================================

export default Object.freeze(products);
