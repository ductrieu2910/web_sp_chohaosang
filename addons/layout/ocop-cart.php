<?php
// Giỏ hàng + "Liên hệ mua hàng" (bản PHP của CartContext / QuickQuoteModal trong code Next.js Chợ Hào Sảng).
// Dữ liệu sản phẩm được gắn vào nút dưới dạng JSON, assets/js/ocop-cart.js đọc và xử lý (giỏ lưu ở localStorage,
// đơn hàng / yêu cầu báo giá gửi thẳng vào Google Form => Google Sheet).
require_once(ABSPATH . 'addons/layout/icons.php');

// Ảnh sản phẩm; chưa có ảnh thì dùng ảnh minh hoạ của Chợ Hào Sảng
function ocop_image_url($document_id, $size = "")
{
	if ($document_id == "") {
		return URL . "assets/images/placeholder-product.png";
	}
	return IMAGE_URL . "document/?id=" . $document_id . ($size != "" ? "&" . $size : "");
}

// Thông tin sản phẩm dùng cho giỏ hàng / form liên hệ
function ocop_product_info($appSession, $price_id, $code, $name, $document_id, $unit_price, $currency_id, $unit_name, $spec)
{
	$unit_price = floatval($unit_price);
	$price_display = "Liên hệ";
	if ($unit_price > 0) {
		$price_display = $appSession->getCurrency()->format($currency_id, $unit_price);
		if ($unit_name != "") {
			$price_display .= " / " . $unit_name;
		}
	}
	return [
		"id" => (string)$price_id,
		"code" => (string)$code,
		"name" => (string)$name,
		"url" => URL . $appSession->getTool()->validUrl($name) . "/p-" . $price_id,
		"image" => ocop_image_url($document_id, "h=230"),
		"price" => $unit_price > 0 ? $unit_price : null,
		"priceDisplay" => $price_display,
		"unit" => (string)$unit_name,
		"spec" => (string)$spec,
	];
}

// Giá hiển thị: chưa có giá => "Liên hệ"
function ocop_price_text($appSession, $currency_id, $unit_price, $unit_name)
{
	$unit_price = floatval($unit_price);
	if ($unit_price <= 0) {
		return "Liên hệ";
	}
	return $appSession->getCurrency()->format($currency_id, $unit_price) . ($unit_name != "" ? " / " . $unit_name : "");
}

function ocop_product_attr($info)
{
	return htmlspecialchars(json_encode($info, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), ENT_QUOTES, 'UTF-8');
}

// Tên danh mục theo id (dùng bảng danh mục đã tải ở addons/index.php)
function ocop_category_name($dt_category, $category_id)
{
	static $names = null;
	if ($names === null) {
		$names = [];
		for ($i = 0; $i < $dt_category->getRowCount(); $i++) {
			$name = $dt_category->getString($i, "name_lg");
			$names[$dt_category->getString($i, "id")] = $name != "" ? $name : $dt_category->getString($i, "name");
		}
	}
	return isset($names[$category_id]) ? $names[$category_id] : "";
}

// Dòng đầu thẻ sản phẩm: nhóm hàng (trái) + tình trạng kho (phải)
function ocop_card_meta($category_name, $in_stock)
{
	return '<p class="quantity card-category">' . htmlspecialchars($category_name) . '</p>'
		. '<p class="quantity stock-line' . ($in_stock ? '' : ' is-out') . '"><span class="stock-dot" aria-hidden="true"></span>' . ($in_stock ? 'Còn hàng' : 'Hết hàng') . '</p>';
}

// Hai nút cuối thẻ sản phẩm: icon giỏ hàng (trái) + Liên hệ mua hàng (phải)
function ocop_card_actions($info, $in_stock)
{
	$attr = ocop_product_attr($info);
	$cart_label = $in_stock ? "Thêm vào giỏ hàng" : "Hỏi hàng";
	$contact_label = $in_stock ? "Liên hệ mua hàng" : "Hỏi hàng";
	ob_start();
	?>
	<div class="ocop-card-actions">
		<button type="button" class="ocop-card-cart" <?php echo $in_stock ? "data-ocop-add" : "data-ocop-quote"; ?>="<?php echo $attr; ?>" aria-label="<?php echo $cart_label; ?>" title="<?php echo $cart_label; ?>">
			<?php echo ocop_icon("shopping-cart", 18); ?>
		</button>
		<button type="button" class="ocop-card-contact<?php if (!$in_stock) { echo " is-out"; } ?>" data-ocop-quote="<?php echo $attr; ?>" aria-label="<?php echo $contact_label; ?>" title="<?php echo $contact_label; ?>">
			<?php echo ocop_icon("phone-call", 16); ?>
			<?php if ($in_stock) { ?>
			<span class="ocop-card-contact-long">Liên hệ mua hàng</span><span class="ocop-card-contact-short">Liên hệ</span>
			<?php } else { ?>
			<span>Hỏi hàng</span>
			<?php } ?>
		</button>
	</div>
	<?php
	return ob_get_clean();
}
?>
