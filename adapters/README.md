# Adapters
每平台一份：存取策略（A API／B 公開 web／C 瀏覽器／D 授權 session）、
已知限制、擷取欄位、分級提醒。平台註冊表在 `core/crawler_router.py`，
新增平台必須同時加 adapter 文件與註冊表項目，否則不得宣稱覆蓋該平台。
