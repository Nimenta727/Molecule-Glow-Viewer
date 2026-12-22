# 与经典版的对照

这里的文件回答一个问题：新平台的计算结果和经典版是否一致。

| 文件 | 内容 |
|---|---|
| [../feature-parity.json](../feature-parity.json) | 31 项功能的状态、证据和剩余工作 |
| [cases.json](cases.json) | 每项功能的测试案例、数据和预期 |
| [numerical-baseline.json](numerical-baseline.json) | 三个机制的数值基线，记录了相关源码的哈希 |
| `*-parity-report.txt` | 各模块的逐项对照结果，由 `tools/<名>-parity.mjs` 生成 |
| `assembly-fit-report.txt`、`interaction-6n2y-report.txt`、`second-pair-mbp-report.txt` | 装配、相互作用、第二个两态蛋白的核对 |

`node tools/check-feature-parity.mjs` 检查路径、编号、科学卡和源码哈希。

## 状态的含义

| 状态 | 意思 |
|---|---|
| `implemented_scope` | 声明的范围已实现并有产物证据 |
| `partial` | 部分实现，剩余工作写在 `remaining` |
| `preview_only` | 能看，没有完整对照 |

案例里的 `planned`、`manual-contract` 是还没跑的，`partial-automation` 只覆盖一部分，都不能算通过。

## 重跑数值基线

改了被记录哈希的源码（包括注释）就要重跑：

```bash
npm ci --prefix desktop
node tools/fetch-smoke-structures.mjs --dir desktop/dist/smoke-structures
node tools/parity-numerics.mjs --fixtures desktop/dist/smoke-structures --output docs/parity/numerical-baseline.json
node tools/check-feature-parity.mjs
```

先看数值有没有变，再提交。不能放宽误差、删掉差异或手改哈希来通过。

## 基线证明了什么

脚本直接运行经典代码，与插件的实现比较。

- **KcsA**：对照了速率和开放电流；没有对照随机事件和动画对时钟的影响。
- **ATP 合酶**：对照了转子和质子计数。经典版在位点闭合时计 ATP，新版在位点周期结束时计，两者相差一个 12% 的窗口。
- **腺苷酸激酶**：只对照闭合端的结构域转角和位移，没有对照中间路径。

一致只说明软件算得一样，不说明模型符合实验，也不说明画面相同。
