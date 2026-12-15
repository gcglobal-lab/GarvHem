# Media files

All paths live in `src/config/media.ts`. Replace a file with the same name, or point the config at a new
file. A path set to `null` shows a generated visual instead, so nothing ever looks broken. Files here are
public: never put private documents in this folder.

| File | Size | Aspect | Used on | How to replace |
|---|---|---|---|---|
| `videos/hero-loop.mp4` | 1920x1080, 15 s seamless loop, H.264 yuv420p faststart, no audio, up to 10 MB | 16:9 | Home hero background, for browsers without AV1 | Same name, or `media.hero.video.mp4`. `null` shows the poster only |
| `videos/hero-loop.webm` | Same clip, AV1, up to 8 MB | 16:9 | Home hero (preferred) | Replace together with the MP4, or set `media.hero.video.webm` to `null`. For another codec change `webmType` too (VP9: `video/webm`) |
| `videos/hero-loop-poster.webp` | 1920x1080, up to 120 KB, must match the first frame | 16:9 | Home hero first paint, phones, reduced motion, slow connections | `media.hero.poster` |
| `videos/process.mp4` | 1280x720, 20 to 60 s, up to 3 MB | 16:9 | "See how we work" dialog (Home, How it works) | Same name, or set `media.process.video` to `{ kind: "embed", url: "<YouTube or Vimeo link>" }`. Update `durationLabel` |
| `videos/process.webm` | Same clip, VP9 | 16:9 | Same | Replace together with the MP4, or `null` |
| `videos/process-poster.webp` | 1280x720, up to 80 KB | 16:9 | Cover of the process video | `media.process.poster` |
| `team/hemant-singh.jpg` (not supplied yet) | 1200x1500 | 4:5 | Founder note (Home, About) | Add the file, then set `media.founder.photo` to `{ src: "/media/team/hemant-singh.jpg", width: 1200, height: 1500, alt: "Hemant Singh" }` |
| `images/login.jpg` (not supplied yet) | 1600x2000 | 4:5, safe area in the centre | Sign-in page panel | Add the file, then set `media.login.image` |
| `services/<slug>.jpg` (not supplied yet) | 1600x1200 | 4:3 | Header of each service page | Add the file, then set `media.services["<slug>"]`. Slugs: `custom-software-development`, `recruitment`, `web-development`, `accounting-bookkeeping`, `cloud-services`, `it-support`, `it-consulting`, `dedicated-offshore-talent`, `custom-requirements` |
| `images/og.jpg` (optional) | 1200x630 | 1.91:1 | Social share preview | Set `media.og` to `"/media/images/og.jpg"`. `null` uses the generated image |
| `images/brand/garvhem-logo-original.png` | 1536x1024 | 3:2 | Source artwork, not shown on the site | Keep |
| `images/brand/garvhem-mark.svg` | vector | 13:12 | Brand mark for other uses | Keep |
| `images/brand/icon-192.png`, `icon-512.png` | 192x192, 512x512 | 1:1 | Web app manifest, structured data logo | Same names |

Compress a new hero clip:

```
ffmpeg -i in.mov -an -vf "scale=1920:-2,format=yuv420p" -c:v libx264 -crf 27 -preset veryslow -movflags +faststart hero.mp4
ffmpeg -i in.mov -an -vf "scale=1920:-2" -c:v libvpx-vp9 -crf 38 -b:v 0 hero.webm
ffmpeg -i hero.mp4 -frames:v 1 -quality 80 hero-poster.webp
```

## Hero video sources

`videos/hero-loop.*` is a GARVHEM edit: three office shots (about 8 s) from the Pexels clips below, then a globe
(Natural Earth map data, public domain) and the GARVHEM mark in liquid metal, both drawn in code:

- [Team meeting](https://www.pexels.com/video/7147921/), [7147919](https://www.pexels.com/video/7147919/) and
  [7147920](https://www.pexels.com/video/7147920/)

`videos/hero-hd.*` is the previous hero, a GARVHEM edit (five 4K/1440p shots scaled to 1080p, crossfades, light grade) of free
clips from Pexels, used under the [Pexels licence](https://www.pexels.com/license/) (commercial use allowed,
no attribution required, the clips may not be resold unaltered):

- [A group of people busy working with their computers](https://www.pexels.com/video/a-group-of-people-busy-working-with-their-computers-3249672/)
- [Three people working in an office](https://www.pexels.com/video/three-people-working-in-an-office-4624336/)
- [Team meeting](https://www.pexels.com/video/team-meeting-7147921/)
- [Employees busy working in the office](https://www.pexels.com/video/employees-busy-working-in-the-office-8449543/)
- [Man presenting in a meeting](https://www.pexels.com/video/man-presenting-in-a-meeting-8643891/)

The animated globe is kept as `videos/hero-globe.*`. To switch back to either, point `media.hero` in
`src/config/media.ts` at its files.

## Service card photos

`services/cards/<slug>.webp` (1200x800, the flagship 1800x1012) are the photos on the home page service cards,
set in `media.serviceCards`. They are free Pexels images under the same licence. The flagship photo is a frame
of the "Three people working in an office" clip above.

- `custom-software-development` (`software-developer.webp`, 1800x1200): [Back view shot of a man working on his computer](https://www.pexels.com/photo/back-view-shot-of-a-man-working-on-his-computer-7988113/)
- `recruitment`: [Shaking hands with recruiting manager after job interview](https://www.pexels.com/photo/young-woman-in-business-attire-shaking-hands-with-recruiting-manager-after-job-interview-18848926/)
- `web-development`: [Wireframe sketches in a notebook](https://www.pexels.com/photo/196644/)
- `accounting-bookkeeping`: [A person using a calculator](https://www.pexels.com/photo/a-person-using-a-calculator-8296990/)
- `cloud-services`: [Server racks on data center](https://www.pexels.com/photo/server-racks-on-data-center-4508751/)
- `it-support`: [Man in blue polo shirt with headset using computer](https://www.pexels.com/photo/man-in-blue-polo-shirt-with-headset-using-black-computer-8204318/)
- `it-consulting`: [Women in office using whiteboard](https://www.pexels.com/photo/women-in-office-using-whiteboard-6973351/)

`services/ways/*.webp` (1200x800) are the photos on the Hire, Recruit and Build cards, set in `media.ways`. Same licence:

- `hire`: [Pexels photo 39219751](https://www.pexels.com/photo/39219751/)
- `recruit`: [Pexels photo 5439157](https://www.pexels.com/photo/5439157/)
- `build`: [Pexels photo 7988742](https://www.pexels.com/photo/7988742/)

## "Why teams choose GARVHEM" reel

`videos/reel/<key>.mp4` (1600x900, 6.5 s seamless crossfade loop at the source frame rate, H.264 yuv420p faststart, no audio, under 1.6 MB
each) and `videos/reel/<key>-poster.webp` (the first frame) play behind the cards straight after the home hero, set in
`media.reel`. Only the card in view plays its clip; the next one is loaded ahead. Cards advance every 6 s. Set a `video` to `null` to show the poster only.
GARVHEM edits of free Pexels clips, same licence as above:

- `interview`: [Pexels video 5971798](https://www.pexels.com/video/5971798/)
- `visibility`: [Pexels video 8189002](https://www.pexels.com/video/8189002/)
- `software`: [Pexels video 11274330](https://www.pexels.com/video/11274330/)
- `one-partner`: [Pexels video 7652011](https://www.pexels.com/video/7652011/)
- `scale`: [Pexels video 3252291](https://www.pexels.com/video/3252291/)
- `savings`: [Pexels video 29451670](https://www.pexels.com/video/29451670/)
