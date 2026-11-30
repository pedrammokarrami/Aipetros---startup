# Mixamo Raw Character & Animation Drop-In Folder

Mixamo (`mixamo.com`) requires an interactive Adobe login and cannot be downloaded headlessly.
Drop any Mixamo `.fbx` character/animation downloads here and re-run:

```powershell
blender --background --python scripts/process_characters_blender.py
```

Recommended filenames for automatic conversion into `public/models/characters/`:
- `Idle.fbx`
- `Talking.fbx`
- `Sitting.fbx`
- `Presenting.fbx`
- `Walking.fbx`
