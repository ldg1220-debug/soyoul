"""Build a standalone Korean and English practice shelf with spoken examples."""
from pathlib import Path
import sys

import post_sample


def build():
    return post_sample.build(writing=True)


if __name__=='__main__':
    out=Path(sys.argv[1])
    out.write_text(build())
    print(out.stat().st_size,'bytes')
