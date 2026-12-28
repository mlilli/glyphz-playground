# NOTICE

GlyphZ Website and Playground Copyright 2026 Mike Lilli

This product is licensed under the **Apache License, Version 2.0**. The full text is [`LICENSE.md`](./LICENSE.md).

## Trademarks

The license covers the **code**. It does not grant rights in the **GlyphZ** name, the logomark or the wordmark.
Apache-2.0 §6 says this explicitly.

## Artwork and scenes

These are dedicated to the public domain under [CC0-1.0](https://creativecommons.org/publicdomain/zero/1.0/), not
licensed under Apache-2.0:

- the lighthouse painting and its light masks in `art/lighthouse/`, and the images made from them in `public/hero/`;
- the reference scenes in `src/playground/scenes/` and the test card in `public/playground/`.

## Third-party components

The site runs the GlyphZ engine (`@glyphz/*`, Apache-2.0) from npm. Its lint configuration, `@glyphz/eslint`, also
Apache-2.0, is vendored as a packed tarball in `vendor/glyphz/`.

The built site includes these, installed from npm and not copied into this repository:

- [Astro](https://astro.build) and [Starlight](https://starlight.astro.build), under the MIT License;
- [Pagefind](https://pagefind.app), the site search, under the MIT License;
- the fonts JetBrains Mono (Copyright 2020 The JetBrains Mono Project Authors) and Source Sans 3 (Adobe), each under the
  SIL Open Font License 1.1.
