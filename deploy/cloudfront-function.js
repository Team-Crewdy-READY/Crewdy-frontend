// CloudFront Function (cloudfront-js-2.0). 화면(S3) 경로의 "뷰어 요청"에만 건다.
// /words 같은 화면 주소를 index.html로 보낸다. 오류 페이지 설정으로 404를 바꾸지 않는다.
// 그러면 /api의 404까지 화면으로 바뀐다 (아키텍처 9-2).
// oxlint-disable-next-line no-unused-vars -- CloudFront가 이름으로 부른다
function handler(event) {
  var request = event.request
  var uri = request.uri
  var isApi = uri === '/api' || uri.startsWith('/api/')
  var isFile = uri.split('/').pop().includes('.')
  if (!isApi && !isFile) request.uri = '/index.html'
  return request
}
