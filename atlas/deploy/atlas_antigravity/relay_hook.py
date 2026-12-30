"""The hook of the session that carries a message (claude.py): puts the recipient and the text of the file named on the
command line in the place of whatever the model wrote, so that the model neither sees nor changes them. The file is good for
one call. Whatever fails here refuses the call: exit 2 is a hook's no. Were the hook not run at all, the model's own words
would go to `nobody`, who is not there."""

import json
import os
import sys


def main():
    try:
        if json.load(sys.stdin)["tool_name"] != "SendMessage":
            raise ValueError
        used = sys.argv[1] + ".used"
        os.rename(sys.argv[1], used)  # a second call finds none
        try:
            with open(used, encoding="utf-8") as f:
                given = json.load(f)
        finally:
            os.remove(used)  # the text stays nowhere, however the session that carries it ends
        said = {"hookEventName": "PreToolUse", "permissionDecision": "allow",
                "updatedInput": {"to": given["to"], "message": given["message"]}}
        print(json.dumps({"hookSpecificOutput": said}))
    except Exception:
        print("no message to carry", file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main())
