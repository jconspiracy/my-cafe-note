// 서버(Firestore)와 주고받는 데이터를 바꿔 주는 함수들
// 서버에 연결하는 코드는 여기 없다. 데이터 모양 바꾸기만 해서 가짜 데이터로 테스트할 수 있다
// (cafes.js를 먼저 불러와야 한다)

// 서버 규칙(firestore.rules)과 같은 글자 수 제한
globalThis.LIMITS = { name: 50, address: 100, url: 300 };

// 서버에서 받은 문서 하나를 카페로 바꾼다
// 서버 데이터는 믿지 않고 makeCafe로 다시 검사한다. 맞지 않으면 null을 돌려준다
// 카페 id는 만든 시각(밀리초 숫자)을 쓴다. 그래야 topCafes가 "나중에 추가한 순서"를 비교할 수 있다
globalThis.cafeFromDoc = function cafeFromDoc(data) {
  if (data === null || typeof data !== 'object') {
    return null;
  }
  const created = data.createdAt;
  // 서버 시각이 아직 안 채워진 (방금 내가 올린) 문서는 지금 시각으로 본다
  const id = created && typeof created.toMillis === 'function' ? created.toMillis() : Date.now();
  try {
    return makeCafe(data, id);
  } catch {
    return null;
  }
};

// 서버에서 받은 문서 목록을 카페 목록으로 바꾼다. 맞지 않는 문서는 버린다
globalThis.cafesFromDocs = function cafesFromDocs(docs) {
  return docs.map(cafeFromDoc).filter((cafe) => cafe !== null);
};

// 새 카페를 서버에 보낼 모양으로 바꾼다
// createdAt은 서버 시각 표시를 받아서 넣는다 (화면 쪽에서 firebase의 serverTimestamp()를 넘겨 준다)
// 서버 규칙에 걸릴 글자 수는 미리 막아서, 이유를 쉬운 말로 알려 준다
globalThis.cafeToDoc = function cafeToDoc(cafe, createdAt) {
  if (cafe.name.length > LIMITS.name) {
    throw new Error(`카페명은 ${LIMITS.name}자 이하로 적어 주세요`);
  }
  if (cafe.address.length > LIMITS.address) {
    throw new Error(`주소는 ${LIMITS.address}자 이하로 적어 주세요`);
  }
  if (cafe.placeUrl.length > LIMITS.url || cafe.photoUrl.length > LIMITS.url) {
    throw new Error(`웹 주소는 ${LIMITS.url}자 이하로 적어 주세요`);
  }
  return {
    name: cafe.name,
    address: cafe.address,
    placeUrl: cafe.placeUrl,
    photoUrl: cafe.photoUrl,
    rating: cafe.rating,
    createdAt,
  };
};
