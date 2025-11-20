let map;
let markers = [];
let clusterer;

const SEOUL_API_KEY = "6f727a6c77746c7337344a4f704d4c";
const TOTAL_COUNT = 2741;
const ROWS_PER_REQ = 1000;

const SEOUL_REGIONS = {
  jung: { name: "서울 중구", lat: 37.5636, lng: 126.9978, level: 6 },
  gangbuk: { name: "서울 강북", lat: 37.6396, lng: 127.0257, level: 6 },
  gangseo: { name: "서울 강서", lat: 37.5509, lng: 126.849, level: 6 },
  gangdong: { name: "서울 강동", lat: 37.5301, lng: 127.1238, level: 6 },
  gangnam: { name: "서울 강남", lat: 37.4979, lng: 127.0276, level: 6 },
};

function initMap() {
  const container = document.getElementById("map");
  const options = {
    center: new kakao.maps.LatLng(37.5000225, 127.0355043),
    level: 3,
  };
  map = new kakao.maps.Map(container, options);

  clusterer = new kakao.maps.MarkerClusterer({
    map: map,
    averageCenter: true,
    minLevel: 5,
  });
}

function moveToRegion(key) {
  const region = SEOUL_REGIONS[key];
  if (!region) return;

  const center = new kakao.maps.LatLng(region.lat, region.lng);
  map.setLevel(region.level ?? 6);
  map.setCenter(center);
}

function clearMarkers() {
  if (clusterer) {
    clusterer.clear();
  }
  markers = [];
}

function getMarkerImageByBikeCount(count) {
  let imageSrc;

  if (count === 0) {
    imageSrc = "./images/marker_red.png";
  } else if (count >= 1 && count <= 3) {
    imageSrc = "./images/marker_yellow.png";
  } else {
    imageSrc = "./images/marker_green.png";
  }

  const imageSize = new kakao.maps.Size(24, 35);
  return new kakao.maps.MarkerImage(imageSrc, imageSize);
}

function drawMarkers(rows) {
  clearMarkers();

  rows.forEach((item) => {
    const lat = Number(item.stationLatitude);
    const lng = Number(item.stationLongitude);
    if (isNaN(lat) || isNaN(lng)) return;

    const position = new kakao.maps.LatLng(lat, lng);
    const markerImage = getMarkerImageByBikeCount(item.parkingBikeTotCnt);

    const marker = new kakao.maps.Marker({
      position: position,
      image: markerImage,
    });

    const content = `
      <div style="padding:5px;font-size:0.85rem;">
        <strong>${item.stationName}</strong><br/>
        대여소 ID: ${item.stationId}<br/>
        거치대 수: ${item.rackTotCnt}대<br/>
        이용 가능 자전거: ${item.parkingBikeTotCnt}대
      </div>
    `;

    const infowindow = new kakao.maps.InfoWindow({ content: content });
    let isOpen = false;

    kakao.maps.event.addListener(marker, "click", function () {
      if (isOpen) {
        infowindow.close();
        isOpen = false;
      } else {
        infowindow.open(map, marker);
        isOpen = true;
      }
    });

    markers.push(marker);
  });

  clusterer.addMarkers(markers);
}

function loadBikeData() {
  const info = document.getElementById("info");
  info.innerText = "데이터를 불러오는 중입니다...";

  const promises = [];

  for (let start = 1; start <= TOTAL_COUNT; start += ROWS_PER_REQ) {
    const end = Math.min(start + ROWS_PER_REQ - 1, TOTAL_COUNT);
    const url = `http://openapi.seoul.go.kr:8088/${SEOUL_API_KEY}/json/bikeList/${start}/${end}/`;

    promises.push(
      fetch(url)
        .then((res) => res.json())
        .then((data) => {
          if (data.rentBikeStatus && data.rentBikeStatus.row) {
            return data.rentBikeStatus.row;
          } else {
            return [];
          }
        })
    );
  }

  Promise.all(promises)
    .then((resultArrays) => {
      let allRows = [];
      resultArrays.forEach((rows) => {
        allRows = allRows.concat(rows);
      });

      info.innerText = `총 ${allRows.length}개의 대여소 정보를 불러왔습니다.`;
      drawMarkers(allRows);
    })
    .catch((err) => {
      console.error("데이터 불러오기 실패:", err);
      info.innerText = "데이터를 불러오는 데 실패했습니다.";
    });
}

window.onload = function () {
  kakao.maps.load(function () {
    initMap();
    loadBikeData();
  });

  const reloadBtn = document.getElementById("reloadBtn");
  reloadBtn.addEventListener("click", loadBikeData);

  const regionSelect = document.getElementById("regionSelect");
  const moveRegionBtn = document.getElementById("moveRegionBtn");

  moveRegionBtn.addEventListener("click", function () {
    const key = regionSelect.value;
    if (!key) {
      alert("이동할 서울 지역을 선택해주세요.");
      return;
    }
    moveToRegion(key);
  });
};
