---
title: Share or use a scene
description: The five ways to export a scene from GlyphZ Studio, and how to put one on a website.
---

**Export** saves your scene in one of five ways. All but the still image open in Studio again.

| Export              | What you get                                          | Use it to                       |
| ------------------- | ----------------------------------------------------- | ------------------------------- |
| **Website folder**  | A page that plays the scene, with everything it needs | Show it, or put it on a website |
| **Project file**    | One file with the whole scene in it                   | Keep it, or pass it to someone  |
| **Still image**     | A PNG of the scene                                    | Share or print a picture        |
| **Orpheus scene**   | The files Orpheus's Creator Studio asks for           | Use it in an Orpheus room       |
| **Developer files** | The scene, with code for a project that uses npm      | Build it into an app            |

Before you download, fill in **What it shows**. People who cannot see the scene get those words instead.

## Put a scene on a website

1. Export a **Website folder** and unzip it.
2. Rename the folder to `scene`, and copy it to your website beside your page.
3. Add two lines to the page's `<head>`:

   ```html
   <link rel="stylesheet" href="scene/glyphz.css" />
   <script src="scene/glyphz-player.js" defer></script>
   ```

4. Add this where the scene should go. The folder's `README.txt` has it with your picture's own size filled in:

   ```html
   <div class="glyphz-scene" data-glyphz-scene="scene">
     <img src="scene/still.png" width="1920" height="800" alt="A lighthouse at dusk, with snow falling" />
   </div>
   ```

The still image shows until the scene is ready, and stays if the scene cannot run.

This needs a website you can upload files to. Site builders that only take text and pictures cannot play a scene, but
they can show the still image.

## Who owns it

The scene is yours. **What others may do with it** in the Export window records what you allow. The engine that plays it
is open source under the Apache License 2.0, and its two license files must stay in the folder.

## For developers

The **Developer files** hold the scene as a [manifest](/guides/scene-manifests/), its pictures, and TypeScript that
mounts it. [Getting started](/getting-started/) explains the same code step by step.
