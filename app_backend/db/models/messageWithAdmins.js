module.exports = (sequelize, DataTypes) => {
  const messageWithAdmins = sequelize.define(
    "message_with_admins",
    {
      chat_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "chat_with_admins",
          key: "id",
        },
      },
      sender_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "users",
          key: "id",
        },
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      media: {
        type: DataTypes.ARRAY(DataTypes.STRING),
        allowNull: false,
      },
      is_read: {
        type: DataTypes.BOOLEAN,
        defaultValue: false,
      },
    },
    {
      underscored: true,
      timestamps: true,
      indexes: [
        { fields: ["chat_id"] },
        { fields: ["sender_id"] },
        { fields: ["message"] },
      ],
    }
  );
  //Association
  messageWithAdmins.associate = (models) => {
    messageWithAdmins.belongsTo(models.users, {
      foreignKey: "sender_id",
      as: "Sender",
    });
    messageWithAdmins.belongsTo(models.chatWithAdmins, {
      foreignKey: "chat_id",
    });
  };
  return messageWithAdmins;
};