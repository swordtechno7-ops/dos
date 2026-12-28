"""Download the Overture Maps extracts for Vake (one theme/type per call).

  python tools/fetch_overture.py buildings/building work/
Themes used: places/place buildings/building base/infrastructure base/land base/land_use
Needs: pip install pyarrow
"""
import os, sys
import pyarrow.compute as pc, pyarrow.dataset as ds, pyarrow.fs as fs, pyarrow.parquet as pq
RELEASE = '2026-12-16.0'
X0, Y0, X1, Y1 = 44.730, 41.690, 44.795, 41.7215
theme, typ = sys.argv[1].split('/')
s3 = fs.S3FileSystem(anonymous=True, region='us-west-2', proxy_options=os.environ.get('HTTPS_PROXY'))
d = ds.dataset(f'overturemaps-us-west-2/release/{RELEASE}/theme={theme}/type={typ}/', filesystem=s3, format='parquet')
b = lambda k: pc.field('bbox', k)
t = d.to_table(filter=(b('xmin') < X1) & (b('xmax') > X0) & (b('ymin') < Y1) & (b('ymax') > Y0))
pq.write_table(t, os.path.join(sys.argv[2], f'ov_{typ}.parquet'))
print(typ, t.num_rows)
