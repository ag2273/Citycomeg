# City Com

An online catalogue for a networking and surveillance shop in Cairo. Visitors collect products in a cart and send it to the shop over WhatsApp; the sale itself happens offline.

## Language

### Catalogue

**Product**:
Something the shop sells, identified to customers by its Model.
_Avoid_: Item, SKU

**Model**:
The manufacturer's model number, such as `DGS-F1024`. The most prominent label on every Product. Arabic: الطراز.
_Avoid_: SKU, part number, الموديل

**Category**:
A section of the shop that groups Products. A Product may sit in several. Arabic: القسم.
_Avoid_: Department, tag

**Brand**:
The manufacturer of a Product. Arabic: العلامة التجارية.
_Avoid_: Vendor, supplier, الماركة

**Price on Request**:
The state of a Product with no published price. It can still be added to the Cart. Arabic: السعر عند الطلب.
_Avoid_: Free, zero price, missing price

**List Price**:
The higher, crossed-out price a Product had before its discount. Arabic: قبل الخصم.
_Avoid_: Regular price, original price

**Untracked Stock**:
A Product known to be available, whose quantity the shop has not entered.
_Avoid_: Unlimited stock

**Hidden**:
Not shown anywhere on the storefront, but kept in the admin. Applies to Products and Categories.
_Avoid_: Deleted, draft, disabled

**Logo**:
The picture that stands for a Brand. A Brand without one is shown by its name. Arabic: لوجو العلامة.
_Avoid_: Brand image, icon

**Banner**:
The large area at the top of the home page. It turns through its Slides. Arabic: البانر الرئيسي.
_Avoid_: Hero, carousel, slider

**Slide**:
One page of the Banner: a picture with text, the biggest discounts, or the newest Products. An Admin orders, hides and edits them. Arabic: صفحة البانر.
_Avoid_: Page, which is a text page such as About us

**Featured**:
A Product an Admin marked to appear in its own row on the home page. Arabic: مميز في الرئيسية.
_Avoid_: Banner Products, which appear in a Slide

### Ordering

**Cart**:
The Products and quantities a visitor has collected, kept on the visitor's own device. Arabic: السلة.
_Avoid_: Basket

**Order**:
A Cart that a visitor sent over WhatsApp, as recorded in the admin. It is a request, not a sale. Arabic: الطلب.
_Avoid_: Purchase, checkout, transaction

**Order Message**:
The WhatsApp text that carries the whole Cart to the shop.
_Avoid_: Invoice, receipt

**Provisional Total**:
The sum of an Order's known prices. It excludes Price on Request lines and is not binding. Arabic: الإجمالي المبدئي.
_Avoid_: Total due, amount payable

**Confirmed Order**:
An Order the shop has agreed with the customer. Confirming takes its quantities out of stock; cancelling puts them back.
_Avoid_: Paid order, completed order

### People

**Admin**:
A person allowed to sign in and edit the shop.
_Avoid_: User, owner

**Visitor**:
Anyone using the storefront. Visitors have no accounts.
_Avoid_: User, customer account
