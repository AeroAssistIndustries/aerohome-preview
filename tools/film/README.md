# The hero film

The first screen of the home page shows a film, not live 3D: a still picture is there at once, the film is read
after the rest of the page, and any computer plays it without effort.

- `scene.js` is the scene (house, garden, desert, drone). `index.html` opens it in a browser.
- The film is one lap of the property: 25 seconds, 750 pictures, the end meets the beginning.

```
npm install
npx esbuild tools/film/scene.js --bundle --format=iife --global-name=FILM --target=es2020 --outfile=tools/film/film.js
python3 tools/film/frames.py /tmp/wide wide      # 2560 x 1066, about 10 seconds a picture without a graphics card
python3 tools/film/frames.py /tmp/phone phone    # 1080 x 1452
bash tools/film/join.sh /tmp/wide  assets/film/home-2560.mp4  2560
bash tools/film/join.sh /tmp/wide  assets/film/home-1600.mp4  1600
bash tools/film/join.sh /tmp/phone assets/film/home-phone.mp4 1080
```

The still pictures (`assets/img/hero-*.avif|jpg`) are the first picture of the film, drawn larger. The status panel on
the page reads its numbers from the film's own clock (`OPEN` and `SEC` in `src/site.js`), so change those with the film.
