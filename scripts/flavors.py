"""Shared flavor-family and roast helpers for the build scripts."""
import re

FAMILIES = {
    "Fruity": ["berry", "berries", "cherry", "citrus", "orange", "lemon", "lime", "grapefruit", "tangerine", "mandarin",
               "peach", "apricot", "plum", "mango", "pineapple", "passion", "tropical", "papaya", "grape", "apple", "pear",
               "lychee", "raisin", "currant", "pomegranate", "guava", "melon", "nectarine", "kumquat", "fruit", "date",
               "fig", "cranberry", "yuzu", "persimmon", "banana", "coconut", "kiwi", "tamarind", "zest"],
    "Floral": ["jasmine", "rose", "lavender", "honeysuckle", "lilac", "magnolia", "hibiscus", "floral", "blossom",
               "gardenia", "freesia", "violet", "bergamot", "lily", "narcissus", "orchid", "frangipani", "geranium", "neroli", "wisteria", "verbena", "plumeria", "elderflower", "chamomile", "lemongrass"],
    "Chocolate": ["chocolate", "cocoa", "cacao", "mocha", "fudge", "brownie"],
    "Caramel & nutty": ["caramel", "toffee", "honey", "molasses", "brown sugar", "maple", "butterscotch", "nougat",
                        "almond", "hazelnut", "walnut", "nutty", "nuts", "pecan", "marzipan", "praline", "vanilla", "sugar",
                        "syrup", "baking", "graham", "malt", "pastry", "biscuit", "cookie", "panela", "pistachio", "chestnut", "macadamia", "halvah", "honeycomb", "sugarcane", "cane", "cashew", "brittle", "muscovado"],
    "Spice": ["cinnamon", "clove", "ginger", "nutmeg", "cardamom", "pepper", "anise", "spice", "allspice", "baking spice", "saffron", "turmeric", "coriander", "thyme", "basil"],
    "Boozy": ["wine", "winey", "rum", "whiskey", "brandy", "liqueur", "champagne", "sherry", "bourbon barrel",
              "cognac", "sake", "boozy"],
    "Woody & earthy": ["cedar", "sandalwood", "tobacco", "oak", "wood", "earthy", "smoky", "smoke", "leather",
                       "incense", "spruce", "myrrh"],
}

def families(notes):
    out = []
    text = " " + " ".join(notes).lower() + " "
    for fam, words in FAMILIES.items():
        if any(re.search(r"\b" + re.escape(w), text) for w in words):
            out.append(fam)
    return out

def roast_bucket(roast):
    """Coffee Review roast level -> Light / Medium / Dark."""
    if not roast:
        return None
    r = roast.lower()
    if "medium-light" in r or "light" in r:
        return "Light"
    if "medium-dark" in r or "dark" in r:
        return "Dark"
    if "medium" in r:
        return "Medium"
    return None

def roast_from_text(text):
    """Roast styles mentioned in a roaster's own description (a weaker signal)."""
    t = (text or "").lower()
    out = []
    if re.search(r"\blight", t):
        out.append("Light")
    if re.search(r"\bmedium", t):
        out.append("Medium")
    if re.search(r"\bdark", t):
        out.append("Dark")
    return out
