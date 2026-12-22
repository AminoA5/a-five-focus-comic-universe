# City and intro render scripts

Offline tools behind `preview/hero/`. They need Python with `bpy`, `OpenEXR`, `numpy`, `opencv` and `ffmpeg`.
Run them from a scratch folder that holds a copy of these files (they read and write in the working folder).
Some paths point at `/home/user/a-five-focus-comic-universe`.

1. `posters.py` draws the billboards.
2. `city.py C <0|1|2|3> 1.0 24` renders the four depth layers of the hero shot (`A` is the high establishing shot).
3. `export.py` paints the layers and writes the web images.
4. `anim_hero.py` renders the 7 second video.
5. `city.py D <1|2|3> 1.0 24` then `night.py` make the second scene, the four exam towers (layer 0 of that shot is empty).
