# Fonts

The site uses exactly three typefaces, all at weight 400. Put the licensed files here with these names:

| Family             | Files                                                        | Used for                     |
| ------------------ | ------------------------------------------------------------ | ---------------------------- |
| Signifier          | `Signifier-Regular.woff2`, `Signifier-Italic.woff2`          | Headings, logo plate         |
| Martina Plantijn   | `MartinaPlantijn-Regular.woff2`, `MartinaPlantijn-Italic.woff2` | Body copy, buttons, UI    |
| Courier Prime Sans | `CourierPrimeSans-Regular.woff2`                             | Letter paper, labels, the app |

If a font is installed on the device it is picked up through `local()` first.
`.woff` / `.ttf` / `.otf` also work: update the `url()` lines at the top of `app/globals.css`.
