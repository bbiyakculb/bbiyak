const $ = id => document.getElementById(id);
const gradeNames = {normal:'일반', abyss:'어비스 이상', eclipse:'이클립스 이상'};

function integer(id, max = Infinity) {
  const input = $(id);
  let value = Math.floor(Number(input.value));
  if (!Number.isFinite(value) || value < 0) value = 0;
  value = Math.min(value, max);
  if (String(value) !== input.value) input.value = value;
  return value;
}

function calculate() {
  const stat1 = integer('stat1');
  const stat2 = integer('stat2');
  const increment = integer('increment', 60);
  const total = stat1 + stat2;
  const grade = document.querySelector('input[name="grade"]:checked').value;
  const multiplier = grade === 'normal' ? 1 : 2;
  const base = increment <= 1 ? 1 : increment;
  const low = increment <= 1 ? 12 : 19 + (increment - 2) * 6;
  const high = low + (increment <= 1 ? 6 : 5);
  const extra = total > high ? 1 : 0;
  const required = (base + extra) * multiplier;

  $('total').textContent = total.toLocaleString('ko-KR');
  $('summary').textContent = `${gradeNames[grade]} 장비로 상속 · 인크립트 ${increment}회 · 능력치 총합 ${total}`;
  $('fusionWrap').classList.toggle('hidden', grade !== 'eclipse');
  $('breakdown').innerHTML = total ? [
    `<span class="pill">인크립트 ${increment}회 기준 <b>${base}장</b></span>`,
    `<span class="pill">총합 구간 ${low}~${high}</span>`,
    `<span class="pill">${total < low ? '구간 미달' : total <= high ? '구간 안' : `상한 초과 +1장`}</span>`,
    multiplier === 2 ? `<span class="pill">등급 배수 <b>×2</b></span>` : ''
  ].filter(Boolean).join('') : '';

  const blocked = grade === 'eclipse' && !$('fusionMax').checked;
  $('warning').classList.toggle('hidden', !blocked);
  $('warning').textContent = blocked ? '이클립스 이상 장비는 합성 횟수 MAX 상태에서만 상속할 수 있습니다.' : '';
  $('scrolls').classList.toggle('bad', blocked);
  $('scrolls').textContent = !total ? '—' : blocked ? '상속 불가' : `${required}장`;

  const rows = [['스탯1', stat1], ['스탯2', stat2]].filter(([, value]) => value > 0);
  $('transfer').classList.toggle('hidden', rows.length === 0);
  $('transferBody').innerHTML = rows.map(([name, value]) => {
    const inherited = grade === 'eclipse' ? Math.floor(value * 0.7) : value;
    return `<tr><td>${name}</td><td>${value}</td><td>${inherited}</td></tr>`;
  }).join('');
}

for (const input of document.querySelectorAll('input')) input.addEventListener('input', calculate);
$('resetButton').addEventListener('click', () => {
  $('stat1').value = 0; $('stat2').value = 0; $('increment').value = 1;
  document.querySelector('input[name="grade"][value="normal"]').checked = true;
  $('fusionMax').checked = false; calculate();
});

const dialog = $('excludedDialog');
$('excludedList').innerHTML = INHERIT_EXCLUDED_ITEMS.map(item => `<li>${item}</li>`).join('');
$('excludedButton').addEventListener('click', () => dialog.showModal());
dialog.querySelector('.close').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
calculate();
