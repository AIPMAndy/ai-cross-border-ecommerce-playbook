# 跨境订单贡献 · Order contribution

[手册首页](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/) · [算例正文](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/#worked-example) · [JSON](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/task-examples.json) · [AI 导读](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/llms.txt)

静态网页使用说明，没有远程计算接口。无需登录。可直接按下列公式复算，或打开练习链接，依次填字段并提交。无需打卡、分享、付款或发送咨询。

Read the examples or open a worksheet, fill the fields in order and press Submit. No account, API, progress updates or outreach required. For English, set lang=en in the worksheet link.

- 教学模拟，链接说明方法，示例数字不代表实际经营结果。 Simulations only. Sources document the method. Figures are not observed results.
- 输入只在本页处理。不要填写客户资料，也不要将输入放进链接。 Entries stay on this page. Omit customer data and keep inputs out of links.
- 运费上限 = 售价 − 其他变动成本。订单贡献 = 上限 − 运费。按美分计算。 Shipping limit = price − other variable costs. Contribution = limit − shipping. Use cents.
- 同一币种，非负数，最多 8 位整数和 2 位小数。 Enter nonnegative amounts in one currency. Use up to eight whole digits and two decimals.
- 售价为正，另两项可为零。上限若为负，零运费也无法保本。 Price must be positive. Other costs can be zero. A negative limit means a loss even at zero shipping.
- 用真实结算单核对已付订单、退款和逐单费用。 Reconcile settled orders, refunds and costs.

## 售价 39 美元，运费涨到多少会亏？

How much shipping can a $39 order absorb?

其他变动成本为 26.62 美元，运费上限为 39 − 26.62 = 12.38 美元。运费 8 美元时，每单贡献 4.38 美元。超过上限，单笔贡献为负。

With $26.62 in other variable costs, $39 − $26.62 leaves $12.38 for shipping. At $8 shipping the order contributes $4.38. Above $12.38 the contribution is negative.

[填表复算](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/?lang=zh#worksheet) · [引用这段说明](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/#exercise-1)

1. 实际到账前的售价（美元） / Sale price (USD) · USD · `#wk-field-0` → `39.00`
2. 除运费外的全部变动成本 / Other variable costs (USD) · USD · `#wk-field-1` → `26.62`
3. 实际运费（美元） / Shipping cost (USD) · USD · `#wk-field-2` → `8.00`

提交后检查 / Expected in `#wk-head` → **$4.38**。同时核对说明和建议 `#wk-basis`、`#wk-list`。

同一订单、同一币种，运费只扣一次。平台费、退款预留和获客费需计入其他成本。固定费用另算。实际成交须核对订单结算及退款记录。 Count shipping once. Include platform fees, expected refunds and acquisition costs in other costs. Deduct fixed costs separately. Verify sales against settlement and refund records.

依据 / Method · [第 5 份手册 · 订单成本](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/playbooks/05-economics.md) · [完整利润表](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/#calculator)

下一步 / Next · [填完整成本表 / Check all costs](https://aipmandy.github.io/ai-cross-border-ecommerce-playbook/#calculator)

## 错误与边界 / Errors

`#wk-form button[type="submit"]` → `#wk-error` 为空且 `#wk-label` 标明“本次结果”或 “Your result” 时才读取自填结果。

核对标错的字段后重试。错误时仍可见的教学示例不能当作结果。

Read personal results only when `#wk-error` is empty and `#wk-label` says “Your result”. Correct the indicated field and resubmit. Do not read a worked example as the result of a failed calculation.
