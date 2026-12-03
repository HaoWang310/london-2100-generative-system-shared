# STEPBACK 和极小曲面目录的封面 · Covers for STEPBACK and the minimal surfaces

封面是两个 app 自己画出来的样子（无头 Chrome 截图），放在目录的黑底上，右边是和其他卡片一样的编号标签。

```
python3 -m http.server 8777          # 在仓库根目录
python3 capture-stepback.py http://localhost:8777/incubator/stepback-tower-studio/ sb.png 12000
python3 capture-minimal.py            # 写 ms-full.png、ut.png
python3 compose.py                    # 读 sb.png、ms-full.png，写 assets/catalogue/stepback(-zh).webp、minimal-surfaces(-zh).webp
```

The crops in `compose.py` are for a 1200 × 800 window at 2× (as the capture scripts take it).
