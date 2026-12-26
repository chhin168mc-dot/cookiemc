# Khmer Chat Font (Fabric 1.21.11)

បង្ហាញអក្សរខ្មែរត្រឹមត្រូវក្នុង Minecraft (ប្រូ, ស្ត្រី, ខ្ញុំ ...) ។

- `KhmerShaper` ជំនួសចង្កោមអក្សរខ្មែរនីមួយៗ ដោយ glyph ដែលរៀបទុកជាមុន (តារាង `khmer-shape.bin` បង្កើតដោយ HarfBuzz)
- `NotoSansKhmer-Shaped.ttf` = Noto Sans Khmer + glyph ដែលរៀបរួច (U+EA00–F8FF)
- Mixin លើ `TextVisitFactory` ធ្វើឱ្យវាដំណើរការលើ chat, sign, tooltip, ប្រអប់វាយអក្សរ ...

## Build (វិធីងាយបំផុត សម្រាប់អ្នកគ្មាន PC)
1. upload ថតនេះទៅ GitHub repository
2. Actions → build → ទាញយក artifact `khmer-chat-jar`

## Build ក្នុងម៉ាស៊ីន
JDK 21 + Gradle 8.14: `gradle build` → `build/libs/khmer-chat-1.0.0-protected.jar` → ដាក់ក្នុង `mods/`
ប្រសិនបើ version មិនត្រូវ សូមកែ `gradle.properties` តាម https://fabricmc.net/develop

## ការការពារកូដ (ProGuard)
`gradle build` ដំណើរការ ProGuard ស្វ័យប្រវត្តិលើ jar ដែល remap រួច ដើម្បី៖
- ប្តូរឈ្មោះ class/method/field ទាំងអស់ក្រៅពី entrypoint (`KhmerChatClient`) និង mixin (`TextVisitFactoryMixin`) ទៅជាអក្សរគ្មានន័យ
- លុបកូដស្លាប់ (unused code)
- លុប local-variable names, parameter names, និង line numbers ពីគ្រប់ class ទាំងអស់ (សូម្បីតែ class ដែលរក្សាឈ្មោះ)

ឯកសារលទ្ធផលមានពាក្យ `-protected` ក្នុងឈ្មោះ (ឧ. `khmer-chat-1.0.0-protected.jar`) ចំណែក jar ធម្មតា (`khmer-chat-1.0.0.jar`, មិនបាន obfuscate ទេ) នៅតែត្រូវបង្កើតនៅក្នុង `build/libs` ដូចគ្នា តែ workflow មិន upload ទេ។

**ចំណាំសំខាន់**៖ គ្មានការការពារណាមួយធ្វើឱ្យ jar Java "crack មិនកើតទាល់តែសោះ" នោះទេ — JVM ត្រូវការ bytecode ដែលអានបាន ដើម្បីរត់កម្មវិធី ដូច្នេះអ្នកជំនាញតែងតែអាច decompile ឡើងវិញបាន ទោះបីជាឈ្មោះក្លាយជា `a`, `b`, `c` ក៏ដោយ។ អ្វីដែលខាងលើធ្វើគឺបង្កើន "ភាពលំបាក" ដល់កម្រិតខ្ពស់បំផុតដែលធ្វើទៅបានដោយមិនប៉ះពាល់ដល់ការដំណើរការរបស់ mod (Mixin ត្រូវការរកឃើញ class មួយចំនួនតាមឈ្មោះពិតប្រាកដ) មិនមែនការពារ 100% ទេ។ ប្រសិនបើ `gradle build` បរាជ័យដោយសារ step `obfuscateJar`/ProGuard សូមលុបប្លុក `tasks.register('obfuscateJar', ...)` និងបន្ទាត់ `tasks.named('build') { dependsOn ... }` ចេញពី `build.gradle` ដើម្បីវិលទៅ build ធម្មតាវិញភ្លាមៗ។

## អាជ្ញាបណ្ណ
Noto Sans Khmer: SIL Open Font License 1.1

## កំណត់ទំហំអក្សរខ្មែរ
ប៊ូតុង "ទំហំអក្សរខ្មែរ" នៅជ្រុងខាងលើឆ្វេង ក្នុង Title Screen និង Pause Menu ។ Slider 50%–200% ។ ចុច "រួចរាល់" ដើម្បីរក្សាទុក (`config/khmerchat.properties`) ហើយ Minecraft នឹង reload resources ដើម្បីអនុវត្តទំហំថ្មី ។
