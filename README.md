# Transcore Logistics

Static marketing website for **Transcore Logistics** (`transcorelogistics.in`) — pan-India road freight and transport solutions headquartered in Vadodara, Gujarat.

## Tech Stack
- Pure static HTML5, CSS3, and vanilla JavaScript (zero build step, zero backend, ready for GitHub Pages)
- Shared design system in `assets/css/style.css`
- Progressive client-side behavior in `assets/js/script.js`
- SEO metadata, Open Graph tags, `robots.txt`, and `sitemap.xml`

## Pages
- `index.html` — Homepage with hero, stats, services overview, client marquee (with Pause/Play control), operations gallery, quote request form, and newsletter signup
- `about.html` — Mission, vision, philosophy, core values, and quality standards
- `services.html` — Full Truckload (FTL), LTL, Express Cargo, Interstate Transport, Last Mile & Distribution, and Specialized Cargo
- `network.html` — Client network grouped by Consumer Goods (FMCG), Pharmaceutical, Automotive, and Oil, Energy & Infrastructure
- `careers.html` — Culture, filterable open positions, and job application form
- `contact.html` — Phone, WhatsApp, email, office details, and contact form

## Forms
Quote, Contact, and Career forms validate inputs on blur/submit and let visitors send the pre-filled message directly via **WhatsApp** or **Email** (`mailto:operations.transcorelogistics@gmail.com`) with no backend required.

To enable automatic inbox delivery later, set `formspreeEndpoint` inside `SITE_CONFIG` in `assets/js/script.js`.

## Local Preview
Open `index.html` in a browser or serve locally with:

```bash
python3 -m http.server 8000
```

Then visit `http://localhost:8000`.
