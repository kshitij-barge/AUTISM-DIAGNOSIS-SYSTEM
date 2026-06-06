import os

print("Searching for .1D files in your backend folder...")
found = False

for root, dirs, files in os.walk("."):
    # Check if this folder has .1D files
    d1_files = [f for f in files if f.endswith('.1D')]
    
    if len(d1_files) > 0:
        print(f"\n✅ FOUND THEM!")
        print(f"Path: {root}")
        print(f"File Count: {len(d1_files)}")
        found = True

if not found:
    print("\n❌ CRITICAL: No .1D files found. Did you delete the 'ABIDE_pcp' folder?")