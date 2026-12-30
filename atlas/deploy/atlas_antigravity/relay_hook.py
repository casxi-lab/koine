"""The hook of the session that carries a message (claude.py): puts the recipient and the text of the file named on the
command line in the place of whatever the model wrote, so that the model neither sees nor changes them. Whatever fails here
refuses the call: exit 2 is a hook's no."""

import json
import sys


def main():
    try:
        if json.load(sys.stdin)["tool_name"] != "SendMessage":
            raise ValueError
        with open(sys.argv[1], encoding="utf-8") as f:
            given = json.load(f)
        said = {"hookEventName": "PreToolUse", "permissionDecision": "allow",
                "updatedInput": {"to": given["to"], "message": given["message"]}}
        print(json.dumps({"hookSpecificOutput": said}))
    except Exception:
        print("no message to carry", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
