import os

EXCLUDE = {
    "node_modules",
    ".git",
    "__pycache__",
    ".venv",
    ".next"
}

def print_tree(
    root,
    prefix="",
    is_last=True,
):
    name = os.path.basename(root) or root
    connector = "└── " if is_last else "├── "
    print(prefix + connector + name)

    if not os.path.isdir(root):
        return

    new_prefix = prefix + ("    " if is_last else "│   ")

    try:
        items = [
            item for item in sorted(os.listdir(root))
            if item not in EXCLUDE
        ]
    except PermissionError:
        return

    for index, item in enumerate(items):
        path = os.path.join(root, item)
        is_last_item = index == len(items) - 1
        print_tree(path, new_prefix, is_last_item)


if __name__ == "__main__":
    start_path = "."  # change this to any directory you want
    print_tree(start_path)
