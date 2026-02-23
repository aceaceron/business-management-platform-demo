from pathlib import Path

folder_path = Path(r"C:\Users\Aceron\Documents\_PROJECTS\Business Management Platform 1\business-management-platform\components\ui")

for file in folder_path.iterdir():
    if file.is_file():
        print(file.name)
