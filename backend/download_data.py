import time
from nilearn import datasets
import os

# --- SETTINGS ---
n_subjects = None # Download ALL subjects
data_dir = os.path.join(os.getcwd(), 'data')
max_retries = 100 # It will try 100 times before giving up
retry_delay = 5   # Wait 5 seconds between retries

print(f"--- ROBUST DOWNLOAD MANAGER ---")
print(f"Target: Full Dataset")
print(f"Mode: Auto-Retry Enabled (Will not crash on timeout)")

for attempt in range(max_retries):
    try:
        print(f"\n[Attempt {attempt+1}/{max_retries}] Syncing with ABIDE Server...")
        
        # This function is smart: it skips what you already have
        abide = datasets.fetch_abide_pcp(
            data_dir=data_dir,
            n_subjects=n_subjects,
            pipeline='cpac',
            band_pass_filtering=True,
            global_signal_regression=False,
            derivatives=['rois_ho']
        )
        
        print(f"\n✅ SUCCESS: All files downloaded successfully!")
        print(f"Total subjects on disk: {len(abide.rois_ho)}")
        break # Exit the loop when successful

    except Exception as e:
        print(f"\n⚠️ Connection dropped: {e}")
        print(f"⏳ Retrying in {retry_delay} seconds... (Do not close)")
        time.sleep(retry_delay)

else:
    print("\n❌ Max retries reached. Your internet might be down.")