module.exports = (io) => {
  io.on('connection', (socket) => {
    console.log(`New client connected: ${socket.id}`);

    // Elderly app connects with connection code
    socket.on('register_patient', async ({ connectionCode }) => {
      socket.join(connectionCode);
      console.log(`Patient joined room: ${connectionCode}`);
      
      try {
        const Patient = require('./models/Patient');
        const patient = await Patient.findOne({ connectionCode });
        if (patient) {
          // Store info on socket for disconnect handling
          socket.patientInfo = { patientId: patient._id.toString(), familyId: patient.familyId.toString() };
          
          // Persistent Status Update
          await Patient.findByIdAndUpdate(patient._id, { isConnected: true });

          // Notify web dashboard the device is online using the FAMILY ID room
          io.to(`family_${patient.familyId.toString()}`).emit('patient_status', { 
            isOnline: true, 
            patientId: patient._id.toString()
          });
        }
      } catch (err) {
        console.error('Error in register_patient socket:', err);
      }
    });

    // Explicit logout from app
    socket.on('logout_patient', async () => {
      if (socket.patientInfo) {
        console.log(`Patient logging out: ${socket.patientInfo.patientId}`);
        
        try {
          const Patient = require('./models/Patient');
          await Patient.findByIdAndUpdate(socket.patientInfo.patientId, { isConnected: false });
        } catch (err) {
          console.error('Error in logout_patient socket:', err);
        }

        io.to(`family_${socket.patientInfo.familyId}`).emit('patient_status', { 
          isOnline: false, 
          patientId: socket.patientInfo.patientId 
        });
        // Clear info so disconnect doesn't double-fire
        socket.patientInfo = null;
      }
    });

    // Family web dashboard connects
    socket.on('register_family', ({ familyId }) => {
      socket.join(`family_${familyId}`);
      console.log(`Family joined room: family_${familyId}`);
    });

    socket.on('disconnect', async () => {
      console.log(`Client disconnected: ${socket.id}`);
      if (socket.patientInfo) {
        try {
          const Patient = require('./models/Patient');
          await Patient.findByIdAndUpdate(socket.patientInfo.patientId, { isConnected: false });
        } catch (err) {
          console.error('Error in disconnect status update:', err);
        }

        // Notify dashboard the patient went offline
        io.to(`family_${socket.patientInfo.familyId}`).emit('patient_status', { 
          isOnline: false, 
          patientId: socket.patientInfo.patientId 
        });
      }
    });
  });
};
