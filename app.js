// 규칙 함수(makeCafe, topCafes 등)는 cafes.js에 있다.

const form = document.querySelector('#cafe-form');
const nameInput = document.querySelector('#name');
const addressInput = document.querySelector('#address');
const placeUrlInput = document.querySelector('#place-url');
const photoUrlInput = document.querySelector('#photo-url');
const ratingSelect = document.querySelector('#rating');
const formError = document.querySelector('#form-error');
const cafeList = document.querySelector('#cafe-list');
const listEmpty = document.querySelector('#list-empty');
const topList = document.querySelector('#top-list');
const topEmpty = document.querySelector('#top-empty');

// localStorage: 브라우저 안의 작은 저장 공간. 새로고침해도 남는다
const STORAGE_KEY = 'my-cafe-note-cafes';

// 저장해 둔 카페를 불러온다
// 저장된 내용이 망가졌거나 이상한 값이 섞여 있어도 앱이 멈추지 않게 한다
function loadCafes() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!Array.isArray(saved)) {
      return []; // 처음 열었거나(null) 모양이 틀리면 빈 목록으로 시작
    }

    // 불러온 카페도 규칙 검사를 다시 거친다. 통과하지 못한 것은 건너뛴다
    const cafes = [];
    for (const item of saved) {
      try {
        cafes.push(makeCafe(item, item.id));
      } catch {
        // 규칙에 맞지 않는 카페는 버린다
      }
    }
    return cafes;
  } catch {
    return []; // JSON이 망가져서 읽을 수 없을 때
  }
}

// 지금 목록을 글자(JSON)로 바꿔서 저장한다
// 저장이 막히면(시크릿 모드, 저장 공간 부족 등) 앱은 멈추지 않고 이유만 알려 준다
function saveCafes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(cafes));
  } catch {
    formError.textContent =
      '저장하지 못했어요. 지금 화면에는 보이지만 새로고침하면 사라져요.';
  }
}

// 기록한 카페 목록. 화면은 항상 이 배열대로 그린다
// 저장된 목록이 있으면 불러오고, 없으면 빈 목록으로 시작한다
const cafes = loadCafes();

// 배열 내용을 화면에 다시 그린다
function renderList() {
  cafeList.innerHTML = '';

  for (const cafe of cafes) {
    const item = document.createElement('li');
    item.className = 'cafe-item';

    const title = document.createElement('strong');
    title.textContent = cafe.name; // textContent는 입력한 글자를 그대로 글자로만 보여 준다

    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.textContent = '★'.repeat(cafe.rating);

    const address = document.createElement('div');
    address.className = 'cafe-address';
    address.textContent = cafe.address || '주소 없음';

    // 왼쪽: 카페 정보, 오른쪽 끝: 삭제 버튼
    const info = document.createElement('div');
    info.append(title, ' ', stars, address);

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-button';
    deleteButton.textContent = '✕';
    deleteButton.setAttribute('aria-label', `${cafe.name} 삭제`); // 화면 읽기 프로그램용 설명
    deleteButton.addEventListener('click', () => deleteCafe(cafe.id));

    item.append(info, deleteButton);
    cafeList.appendChild(item);
  }

  listEmpty.hidden = cafes.length > 0;
}

// 사진이 없거나 못 불러올 때 대신 보여 줄 상자를 만든다
function makePhotoPlaceholder() {
  const box = document.createElement('div');
  box.className = 'photo-placeholder';
  box.textContent = '사진 없음';
  return box;
}

// 별점이 높은 3곳을 카드로 그린다
function renderTop() {
  topList.innerHTML = '';

  for (const cafe of topCafes(cafes)) {
    const card = document.createElement('article');
    card.className = 'top-card';

    // 사진: 안전한 주소일 때만 보여 주고, 못 불러오면 "사진 없음" 상자로 바꾼다
    const photoBox = document.createElement('div');
    photoBox.className = 'top-photo';
    if (cafe.photoUrl && isSafeUrl(cafe.photoUrl)) {
      const img = document.createElement('img');
      img.src = cafe.photoUrl;
      img.alt = `${cafe.name} 대표 사진`;
      img.referrerPolicy = 'no-referrer'; // 일부 사진 사이트가 막는 것을 줄인다
      img.addEventListener('error', () => img.replaceWith(makePhotoPlaceholder()));
      photoBox.appendChild(img);
    } else {
      photoBox.appendChild(makePhotoPlaceholder());
    }

    const title = document.createElement('strong');
    title.textContent = cafe.name;

    const stars = document.createElement('span');
    stars.className = 'stars';
    stars.textContent = '★'.repeat(cafe.rating);

    const address = document.createElement('div');
    address.className = 'cafe-address';
    address.textContent = cafe.address || '주소 없음';

    card.append(photoBox, title, ' ', stars, address);

    // 링크: 입력했고 안전한 주소일 때만 만든다
    if (cafe.placeUrl && isSafeUrl(cafe.placeUrl)) {
      const link = document.createElement('a');
      link.href = cafe.placeUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer'; // 새 창이 이 페이지를 건드리지 못하게 한다
      link.textContent = '네이버 플레이스에서 보기';
      card.appendChild(link);
    }

    topList.appendChild(card);
  }

  topEmpty.hidden = cafes.length > 0;
}

// 추천 3곳과 전체 목록을 모두 다시 그린다
function render() {
  renderTop();
  renderList();
}

// id가 같은 카페 하나를 배열에서 빼고, 저장하고, 화면을 다시 그린다
function deleteCafe(id) {
  const index = cafes.findIndex((cafe) => cafe.id === id);
  if (index === -1) {
    return;
  }
  cafes.splice(index, 1);
  saveCafes();
  render();
}

form.addEventListener('submit', (event) => {
  event.preventDefault(); // 페이지가 새로고침되지 않게 한다

  try {
    // 검사와 카페 만들기는 cafes.js가 한다. 잘못된 값이면 오류를 던진다
    const cafe = makeCafe(
      {
        name: nameInput.value,
        address: addressInput.value,
        placeUrl: placeUrlInput.value,
        photoUrl: photoUrlInput.value,
        rating: ratingSelect.value,
      },
      Date.now(),
    );

    formError.textContent = ''; // 지난 안내를 지운다 (저장이 실패하면 아래에서 다시 채워진다)
    cafes.push(cafe);
    saveCafes();
    render();

    form.reset();
    nameInput.focus();
  } catch (error) {
    // 입력한 값은 그대로 두고, 무엇이 문제인지만 알려 준다
    formError.textContent = error.message;
  }
});

render();
