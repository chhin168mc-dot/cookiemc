# Khmer Chat Font – multi-version build (fixed)

## What was broken

| Problem | Fix |
|--------|-----|
| `fabric-1.16-1.21` used **1.20+ APIs** (`DrawContext`, `ButtonWidget.builder`) for all of 1.16–1.21 | Split into **`fabric-1.16-1.19`** (shaping only) and **`fabric-1.16-1.21`** (full UI, 1.20+) |
| Legacy yarn for **1.13 / 1.13.1** is empty (`[]`) | Build **1.13.2 only** |
| `curl \| jq` failed silently / exit 1 | Use Python to parse yarn JSON + explicit error |
| Loom 1.14 requires Gradle 9.2+ | Use **Gradle 9.2.1** for 1.13–1.21, **9.8.0** for 26.x |

## Modules

| Folder | MC versions | Features |
|--------|-------------|----------|
| `forge-1.12.2` | 1.12.2 | Forge |
| `legacy-1.13` | 1.13.2 | Legacy Fabric shaping |
| `fabric-1.14-1.15` | 1.14–1.15.2 | TextRenderer mixin |
| `fabric-1.16-1.19` | 1.16–1.19.4 | TextVisitFactory mixin |
| `fabric-1.16-1.21` | 1.20–1.21.11 | Full shaping + size screen |
| `fabric-26.x` | 26.x | Newer snapshots |

## Run the workflow

GitHub → Actions → **build-all** → Run workflow

Artifacts: per-version jars + `khmer-chat-universal.jar`
