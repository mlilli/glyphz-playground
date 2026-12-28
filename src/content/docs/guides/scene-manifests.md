---
title: Scene manifests
description: The JSON document that describes a GlyphZ scene, and how to validate it.
---

A scene is a JSON **manifest**: data only, never code. It names the behaviors and strategies it needs, and the host
supplies them. Because it is plain data, a manifest can be stored, versioned, validated and loaded from anywhere on your
origin.

## The shape

```json
{
  "schemaVersion": 1,
  "id": "night-ridge",
  "metadata": { "title": "Night ridge", "license": "CC0-1.0" },
  "viewport": { "aspectRatio": 2.4, "coordinateSpace": "normalized", "fit": "cover" },
  "rendering": { "presentation": "ansi", "mapping": "quadrant", "palette": "dusk", "grid": { "columns": 120 } },
  "palettes": { "dusk": { "colors": ["#05070f", "#2a4d6e", "#f2e6c9"] } },
  "inputs": { "cityPowered": { "type": "boolean", "default": true } },
  "behaviors": [
    {
      "id": "sky",
      "type": "glyphz.procedural.gradient",
      "version": 1,
      "config": { "from": "#05070f", "to": "#2a4d6e" }
    }
  ],
  "layers": [
    {
      "id": "sky",
      "source": { "type": "procedural", "behavior": "sky" },
      "transform": { "x": 0, "y": 0, "width": 1, "height": 1 }
    }
  ]
}
```

| Field           | Required | What it holds                                                                                 |
| --------------- | -------- | --------------------------------------------------------------------------------------------- |
| `schemaVersion` | Yes      | `1`, the current version                                                                      |
| `id`            | Yes      | The scene's id                                                                                |
| `metadata`      | Yes      | `title` and `license`, plus optional `author` and `description`                               |
| `viewport`      | Yes      | `aspectRatio`, `fit` (`cover` or `contain`), an optional `anchor`, and normalized coordinates |
| `rendering`     | Yes      | The [presentation](/presentations/), mapping, palette, color matching, grid and dithering     |
| `layers`        | Yes      | What is drawn, back to front: see [Layers and assets](/guides/layers/)                        |
| `assets`        | No       | Images by id, with `src` resolved against the manifest's URL                                  |
| `palettes`      | No       | Named color lists                                                                             |
| `inputs`        | No       | Values the host can change: see [Inputs and bindings](/guides/inputs-and-bindings/)           |
| `bindings`      | No       | Inputs wired to layer properties                                                              |
| `behaviors`     | No       | Behavior instances: see [Behaviors](/guides/behaviors/)                                       |
| `environment`   | No       | Time of day and lighting: see [Lighting](/guides/lighting/)                                   |
| `surfaces`      | No       | Small displays such as a CRT screen: see [Surfaces](/guides/surfaces/)                        |
| `extensions`    | No       | Namespaced data for tools (`vendor.name` keys); the runtime never reads it                    |

## Validating

`mount()` validates every manifest before it starts. To check one yourself, for example in a build step or an editor:

```ts
import { parseManifest, validateManifest } from '@glyphz/schema';

const result = validateManifest(JSON.parse(text));

if (!result.ok) {
  for (const issue of result.issues) console.warn(issue.path, issue.code, issue.message);
}

// Or throw a GlyphZManifestError listing every issue:
const manifest = parseManifest(JSON.parse(text));
```

Each issue carries a JSON Pointer `path`, such as `/layers/2/transform/width`, so a tool can point at the exact field.
Treat manifests from outside your own code as untrusted and validate them first: the validator is strict and rejects
unknown fields.

## Time in manifests

Durations are written in milliseconds and run on a fixed 60 Hz simulation clock. `toTicks()` from `@glyphz/schema`
converts between the two: `toTicks(3000)` is `180`.

## Versions

A future schema version will come with a migration from version 1. `GlyphZManifestMigrator`, from
`@glyphz/schema/migrations`, runs the chain.
