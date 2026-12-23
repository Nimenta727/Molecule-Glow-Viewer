# 查结构

写进作品之前必须查，不凭记忆。

```bash
# 标题、原子数、链数
curl -s https://data.rcsb.org/rest/v1/core/entry/6ZPO | python -c "import sys,json;d=json.load(sys.stdin);i=d['rcsb_entry_info'];print(d['struct']['title'],i['deposited_atom_count'],i['deposited_polymer_entity_instance_count'])"
# 部件名称、链、小分子
curl -s -X POST https://data.rcsb.org/graphql -H "Content-Type: application/json" -d "{\"query\":\"{entry(entry_id:\\\"6ZPO\\\"){polymer_entities{rcsb_polymer_entity{pdbx_description}rcsb_polymer_entity_container_identifiers{asym_ids auth_asym_ids}}nonpolymer_entities{nonpolymer_comp{chem_comp{id name}}}}}\"}"
# 按关键词找编号
curl -s -X POST https://search.rcsb.org/rcsbsearch/v2/query -H "Content-Type: application/json" -d "{\"query\":{\"type\":\"terminal\",\"service\":\"full_text\",\"parameters\":{\"value\":\"ATP synthase bovine monomer\"}},\"return_type\":\"entry\"}"
```

在 Studio 里用 `studio.structures()`，在经典版里用 `glow.info()`。

## 两套编号

| 选择语言 | 编号 | 用途 |
|---|---|---|
| `chain`、`resi` | 作者编号 | 论文里用的，默认用它 |
| `label_asym`、`label_seq` | mmCIF 内部编号 | 程序和数据库对应用 |

两者可能差很多。选中之后核对残基名，如 `resi 57` 是不是论文说的那个。

## 核对

- 物种和论文一致吗？不一致就写明是代用结构。
- 是野生型还是突变体？例如 5VK6 是 E71A。
- 有没有缺失的残基、融合蛋白或抗体片段？
- 组装体对吗？晶体里的一份不一定是工作状态。
- 小分子是天然底物，还是类似物、抑制剂？

## 用过的结构

| 主题 | 编号 |
|---|---|
| ATP 合酶（牛，c8） | 6ZPO；另外的旋转状态 6ZQM、6ZQN |
| ATP 合酶（PS3，c10） | 6N2Y |
| ATP 合酶（大肠杆菌，c10） | 6OQR、6OQS |
| KcsA 钾通道 | 1K4C 关、5VK6 开、5VKE 失活、2HVK TBA、2ITD Ba²⁺ |
| 腺苷酸激酶 | 4AKE 开、1AKE 闭 |
| 麦芽糖结合蛋白 | 1OMP 开、1ANF 闭 |
| 呼吸链 | 5GUP（猪 I₁III₂IV₁）、1HRC（马细胞色素 c） |
| 光反应 | 3JCU、6RQF、5L8R、6FKF、1PLC、1A70、1FNB |
| 鞭毛马达 | 7CGO（杆、环、钩）、8YJT（C 环）、6YKM（定子）、1UCU（鞭毛丝） |
| 核糖体 | 4V6F（嗜热栖热菌，带 mRNA 和三个 tRNA） |
| 其他 | 1AON GroEL、1KX5 核小体、5LE5 蛋白酶体、6VXX 刺突蛋白、4HHB 血红蛋白 |

工坊“资源”区里的结构已登记来源、授权和哈希，优先用它们。
