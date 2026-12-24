// Ягона рендерери чек: receipt.html ва барнома ҳарду аз ҳамин истифода мебаранд.
// Шаблон: receipt-bg.jpg (864×1152).
(function () {
  var ROWS = { id: 490, pkg: 563, price: 635, recipient: 707, name: 778, date: 849 };
  var RIGHT = 788, MAX = 360;

  function font(size) { return '700 ' + size + 'px -apple-system, "Segoe UI", Roboto, Arial, sans-serif'; }

  function fit(ctx, value, y, color) {
    var size = 28;
    ctx.fillStyle = color;
    ctx.font = font(size);
    while (size > 20 && ctx.measureText(value).width > MAX) ctx.font = font(--size);
    if (ctx.measureText(value).width <= MAX) return ctx.fillText(value, RIGHT, y);
    // Матни дароз: ду сатр
    var words = value.split(' '), first = '';
    while (words.length && ctx.measureText((first + ' ' + words[0]).trim()).width <= MAX) first = (first + ' ' + words.shift()).trim();
    var rest = words.join(' ');
    if (!first) {
      var chars = Array.from(value);
      while (chars.length && ctx.measureText(first + chars[0]).width <= MAX) first += chars.shift();
      rest = chars.join('');
    }
    if (ctx.measureText(rest).width > MAX) {
      var tail = Array.from(rest);
      while (tail.length && ctx.measureText(tail.join('') + '…').width > MAX) tail.pop();
      rest = tail.join('') + '…';
    }
    ctx.fillText(first, RIGHT, y - 13);
    ctx.fillText(rest, RIGHT, y + 13);
  }

  window.drawReceiptCard = function (canvas, data, src) {
    return new Promise(function (resolve, reject) {
      var bg = new Image();
      bg.onload = function () {
        canvas.width = 864; canvas.height = 1152;
        var ctx = canvas.getContext('2d');
        ctx.drawImage(bg, 0, 0, 864, 1152);
        ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
        var price = Number(String(data.price || '').replace(',', '.').replace(/[^0-9.]/g, ''));
        var values = Object.assign({}, data, { price: price ? price.toFixed(2) + ' сомонӣ' : String(data.price || '') });
        Object.keys(ROWS).forEach(function (key) {
          fit(ctx, String(values[key] || '—'), ROWS[key], key === 'price' ? '#4ee6a8' : '#ffffff');
        });
        resolve(canvas);
      };
      bg.onerror = reject;
      bg.src = src || './receipt-bg.jpg';
    });
  };
})();
