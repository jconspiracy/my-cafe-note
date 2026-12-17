// 내 카페 노트의 규칙 함수들
// 화면 파일(index.html)에서도, 테스트에서도 쓸 수 있게 export 대신 globalThis에 등록한다

// 안전한 웹 주소인지 확인한다 (http:// 또는 https:// 만 허용)
// 'javascript:...' 같은 주소를 링크나 사진에 넣으면 위험해서 막는다
globalThis.isSafeUrl = function isSafeUrl(url) {
  if (typeof url !== 'string') {
    return false;
  }
  try {
    const { protocol } = new URL(url);
    return protocol === 'http:' || protocol === 'https:';
  } catch {
    return false; // 주소 모양이 아니면 URL()이 오류를 낸다
  }
};

// 폼에서 받은 값을 검사하고, 저장할 카페 하나로 만들어 돌려준다
// 잘못된 값이면 이유를 담은 오류를 던진다
globalThis.makeCafe = function makeCafe(input, id) {
  const name = String(input.name ?? '').trim();
  if (name === '') {
    throw new Error('카페명을 입력하세요');
  }

  const rating = Number(input.rating);
  if (![1, 2, 3, 4, 5].includes(rating)) {
    throw new Error('별점은 1~5 중에서 고르세요');
  }

  const address = String(input.address ?? '').trim();
  const placeUrl = String(input.placeUrl ?? '').trim();
  const photoUrl = String(input.photoUrl ?? '').trim();

  // 링크와 사진 주소는 비워 둘 수 있다. 쓸 거면 안전한 주소여야 한다
  if (placeUrl !== '' && !isSafeUrl(placeUrl)) {
    throw new Error('플레이스 주소는 http:// 또는 https://로 시작해야 해요');
  }
  if (photoUrl !== '' && !isSafeUrl(photoUrl)) {
    throw new Error('사진 주소는 http:// 또는 https://로 시작해야 해요');
  }

  return { id, name, address, placeUrl, photoUrl, rating };
};

// 별점이 높은 카페를 count곳 고른다 (기본 3곳)
// 별점이 같으면 나중에 추가한 카페(id가 큰 쪽)가 먼저다
// 원래 목록은 바꾸지 않는다
globalThis.topCafes = function topCafes(cafes, count = 3) {
  return [...cafes]
    .sort((a, b) => b.rating - a.rating || b.id - a.id)
    .slice(0, count);
};
