# Audit of version 2.3, and what version 3 does about it

| What was wrong | What version 3 does |
|---|---|
| One flat campus grid with overlapping labels. No city to look at | Two layers in 3D: your park with factories, and three cities with districts, shops for rent, chains and rivals |
| Painted pictures of different styles and sizes, 49 MB | Buildings, people and 40 products built in code in one style, colored with your brand |
| Factory size and director hardly changed the product | Quality is a sum you can read: machines, director, materials, know-how, development |
| No reason given for good or bad sales | Every sale answers four questions per customer group: know it, find it, want it, like the price. The weakest is red, with a button to fix it |
| Targeting had no visible effect | Eight customer groups. Size, look, specials, recipe, brand, price and media each move them differently |
| Few products, all alike | 40 kinds in five industries, three sizes, four looks, six specials per industry, three depths of development |
| Everybody started the same, with long waits | Business cases, then two starts: entrepreneur and business angel. Four stages open the rest |
| Working for other brands was hidden | Contracts page: make goods for others, or lend your name |
| One save in browser storage, no way to load | A save for each way to play, a second copy, save to file, protection against an old tab, last saved time |
| No version number | Version and date in the menu, with a button that looks for a newer one |
| Small text, menus made for one screen size | Checked at 1024×768, 1180×820, 1280×800 and 1440×900 |

## Balance, from simulated players

- Every case can be solved by plain play, and never by waiting.
- A focused entrepreneur becomes a start-up in about six months and a small company in about eight.
- An overpriced product for the wrong people stays at the kitchen table for most of a year.

`tests/starts.test.ts` and `tests/rules.test.ts` hold these checks.
