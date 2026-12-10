"""Reproduce a saved scenario without the browser.

Example: python run_scenario.py scenarios/tsunami.json --output outputs/tsunami.zip
"""
import argparse
import json
from pathlib import Path
from main import calculate, export_zip


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scenario',type=Path)
    parser.add_argument('--output',type=Path,default=Path('outputs/run.zip'))
    args=parser.parse_args()
    result=calculate(json.loads(args.scenario.read_text(encoding='utf-8')))
    args.output.parent.mkdir(parents=True,exist_ok=True)
    args.output.write_bytes(export_zip(result))
    print(f"Saved {result['hazard']} run to {args.output.resolve()}")
    print(f"Peak absolute field value: {result['summary']['peak_abs']:.6g} {result['units']}")


if __name__=='__main__':main()
