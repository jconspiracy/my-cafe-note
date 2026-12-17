// 규칙 함수(makeCafe, topCafes 등)는 cafes.js, 서버 데이터 변환은 store.js에 있다.

const form = document.querySelector('#cafe-form');
const nameInput = document.querySelector('#name');
const addressInput = document.querySelector('#address');
const placeUrlInput = document.querySelector('#place-url');
const photoUrlInput = document.querySelector('#photo-url');
const ratingSelect = document.querySelector('#rating');
const submitButton = form.querySelector('button[type="submit"]');
const formError = document.querySelector('#form-error');
const cafeList = document.querySelector('#cafe-list');
const listEmpty = document.querySelector('#list-empty');
const topList = document.querySelector('#top-list');
const topEmpty = document.querySelector('#top-empty');
const loadStatus = document.querySelector('#load-status');

// 한 번에 받아 올 카페 수 (서버 규칙의 한도 50과 같다)
const LOAD_LIMIT = 50;

// 서버에 연결한다 (설정값은 firebase-config.js)
firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// 화면에 보여 줄 카페 목록. 서버에서 받아 와서 채운다
let cafes = [];

// 서버에서 최근 카페 50개를 받아 와서 화면을 다시 그린다
async function loadCafes() {
  loadStatus.className = 'load-status';
  loadStatus.textContent = '불러오는 중...';
  try {
    const snapshot = await db
      .collection('cafes')
      .orderBy('createdAt', 'desc')
      .limit(LOAD_LIMIT)
      .get();
    // 받은 문서는 믿지 않고 다시 검사한다. 맞지 않는 문서는 버려진다
    // 수정할 때 어느 문서인지 알 수 있게, 서버의 문서 번호(docId)를 카페에 붙여 둔다
    cafes = [];
    for (const doc of snapshot.docs) {
      const cafe = cafeFromDoc(doc.data());
      if (cafe !== null) {
        cafe.docId = doc.id;
        cafes.push(cafe);
      }
    }
    loadStatus.textContent = '';
    render();
  } catch (error) {
    // 인터넷이 끊겼거나, 규칙에 막혔거나, 무료 한도를 넘었을 때
    console.error(error);
    loadStatus.className = 'load-status error';
    loadStatus.textContent = '카페 목록을 불러오지 못했어요. 잠시 뒤 새로고침해 보세요.';
  }
}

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

    const info = document.createElement('div');
    info.append(title, ' ', stars, address);

    const editButton = document.createElement('button');
    editButton.type = 'button';
    editButton.className = 'edit-button';
    editButton.textContent = '수정';
    editButton.setAttribute('aria-label', `${cafe.name} 수정`);
    editButton.addEventListener('click', () => startEdit(cafe));

    item.append(info, editButton);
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

// 서버에 저장하는 동안 버튼을 잠가서, 연달아 눌러 같은 카페가 여러 번 올라가는 것을 막는다
let saving = false;

// 수정 중인 카페의 서버 문서 번호. null이면 "새 카페 추가" 모드다
let editingDocId = null;
const formTitle = document.querySelector('#form-title');
const cancelButton = document.querySelector('#cancel-edit');

// 폼을 "수정 모드"로 바꾸고 고칠 카페의 값을 채운다
function startEdit(cafe) {
  editingDocId = cafe.docId;
  nameInput.value = cafe.name;
  addressInput.value = cafe.address;
  placeUrlInput.value = cafe.placeUrl;
  photoUrlInput.value = cafe.photoUrl;
  ratingSelect.value = String(cafe.rating);
  formTitle.textContent = '카페 수정';
  submitButton.textContent = '수정 저장';
  cancelButton.hidden = false;
  formError.textContent = '';
  form.scrollIntoView({ behavior: 'smooth' });
  nameInput.focus();
}

// 폼을 "새 카페 추가" 모드로 되돌리고 입력을 비운다
function endEdit() {
  editingDocId = null;
  form.reset();
  formTitle.textContent = '카페 추가';
  submitButton.textContent = '추가';
  cancelButton.hidden = true;
}

cancelButton.addEventListener('click', () => {
  endEdit();
  formError.textContent = '';
});

form.addEventListener('submit', async (event) => {
  event.preventDefault(); // 페이지가 새로고침되지 않게 한다
  if (saving) {
    return;
  }

  let doc;
  try {
    // 검사와 카페 만들기는 cafes.js가 한다. 잘못된 값이면 오류를 던진다
    // id는 서버에 보내지 않아서 아무 숫자(0)를 넣는다
    const cafe = makeCafe(
      {
        name: nameInput.value,
        address: addressInput.value,
        placeUrl: placeUrlInput.value,
        photoUrl: photoUrlInput.value,
        rating: ratingSelect.value,
      },
      0,
    );
    // createdAt은 서버가 정한 시각이 들어가게 표시만 해 둔다 (내 컴퓨터 시계를 믿지 않는다)
    doc = cafeToDoc(cafe, firebase.firestore.FieldValue.serverTimestamp());
  } catch (error) {
    // 입력한 값은 그대로 두고, 무엇이 문제인지만 알려 준다
    formError.textContent = error.message;
    return;
  }

  saving = true;
  submitButton.disabled = true;
  formError.textContent = '저장하는 중...';
  try {
    if (editingDocId === null) {
      await db.collection('cafes').add(doc);
    } else {
      // 수정할 때는 올린 시각(createdAt)을 건드리지 않는다
      const { createdAt, ...fields } = doc;
      await db.collection('cafes').doc(editingDocId).update(fields);
    }
    formError.textContent = '';
    endEdit();
    nameInput.focus();
    await loadCafes(); // 서버의 새 목록을 다시 받아 온다
  } catch (error) {
    console.error(error);
    // 서버 규칙이 거절했거나, 인터넷이 끊겼을 때. 입력한 값은 그대로 둔다
    formError.textContent =
      error.code === 'permission-denied'
        ? '서버가 저장을 거절했어요. 입력한 내용을 확인해 주세요.'
        : '저장하지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
  } finally {
    saving = false;
    submitButton.disabled = false;
  }
});

render();
loadCafes();
