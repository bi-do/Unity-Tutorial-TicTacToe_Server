const { v4: uuidv4 } = require("uuid");

module.exports = function (server) {
  const io = require("socket.io")(server, {
    transports: ["websocket"],
  });

  // 방 정보
  var rooms = [];               // 게임 대기방

  var socket_rooms = new Map(); // 게임 진행방

  io.on("connection", (socket) => {
    // 서버 구현
    console.log("A user connected: ", socket.id);

    // 특정 Socket이 방을 입장했을 때 처리
    // 1. 대기방에 방이 있을 시 입장
    // 2. 대기방에 방이 없으면 새로 생성 후 입장
    if (rooms.length > 0) {
      var roomId = rooms.shift();
      socket.join(roomId);
      socket.emit("joinRoom", { roomId: roomId });
      socket.to(roomId).emit("startGame", { roomId: roomId });
      socket_rooms.set(socket.id,roomId);
    }else{
        var roomId = uuidv4();
        socket.join(roomId);
        socket.emit('createRoom' , {roomId:roomId});
        rooms.push(roomId);
        socket_rooms.set(socket.id,roomId);
    }

    // 특정 Socket이 방을 나갔을 때 처리
    socket.on('leaveRoom', function(data){
        var roomId = data.roomId;
        socket.leave(roomId);
        socket_rooms.delete(socket.id);
        socket.emit('exitRoom');
        socket.to(roomId).emit('endGame');

        // 혼자 들어간 방에서 나갈 때 방 삭제
        const roomidx = rooms.indexOf(roomId);
        if(roomidx !== -1){
            rooms.splice(roomidx,1);
            console.log('Room deleted:' , roomId);
        }

        // 방 나간 소켓 정보 삭제
        socket_rooms.delete(socket.id);
    });

    // 소켓이 특정 Blcok을 터치했을 때 처리
    socket.on('doPlayer',function(playerInfo){
        var roomId = playerInfo.roomId;
        var blockIndex = playerInfo.blockIndex;

        console.log('Player action in room :' , roomId , 'Block index:' , blockIndex);
        socket.to(roomId).emit('doOpponent', { blockIndex : blockIndex});
    })

  });
};
