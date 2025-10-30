module.exports = (sequelize, DataTypes) => {
  const factoryMessageWithAdmins = sequelize.define(
    "factory_message_with_admins",
    {
      chat_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
        references: {
          model: "factory_chat_with_admins",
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
  factoryMessageWithAdmins.associate = (models) => {
    factoryMessageWithAdmins.belongsTo(models.users, {
      foreignKey: "sender_id",
      as: "Sender",
    });
    factoryMessageWithAdmins.belongsTo(models.factoryChatWithAdmins, {
      foreignKey: "chat_id",
    });
  };
  return factoryMessageWithAdmins;
};