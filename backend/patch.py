import re

with open('app/models.py', 'r', encoding='utf-8') as f:
    content = f.read()

def replacer(match):
    class_name = match.group(1)
    return f'class {class_name}(SQLModel, table=True):\n    __tablename__ = "{class_name}"'

new_content = re.sub(r'class ([a-zA-Z0-9_]+)\(SQLModel, table=True\):', replacer, content)

with open('app/models.py', 'w', encoding='utf-8') as f:
    f.write(new_content)
print('Updated models.py')
